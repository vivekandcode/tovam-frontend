import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  Bot,
  Cpu,
  MessageSquare,
  Plus,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Select,
  Spinner,
  Textarea,
  useToast,
} from '../../components/common';
import type { Conversation } from '../../types/assistant';
import { useLlms } from '../llms/useLlms';
import {
  useConversation,
  useConversations,
  useDeleteConversation,
  useSendAiChat,
  useUpdateConversation,
} from './useAssistant';

export function AssistantPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const selectedConversationId = searchParams.get('c');
  const [prompt, setPrompt] = useState('');
  const [pendingUserMessage, setPendingUserMessage] = useState<string | null>(null);
  const [selectedModelId, setSelectedModelId] = useState<string>('');
  const [conversationToDelete, setConversationToDelete] = useState<Conversation | null>(null);

  const conversationsQuery = useConversations();
  const conversationDetailQuery = useConversation(selectedConversationId);
  const llmsQuery = useLlms();

  const sendChatMutation = useSendAiChat();
  const updateConversationMutation = useUpdateConversation();
  const deleteConversationMutation = useDeleteConversation();

  const llms = llmsQuery.data ?? [];
  const defaultLlmId = useMemo(() => {
    const active = llms.find((item) => item.isActive);
    return active?.id ?? llms[0]?.id ?? '';
  }, [llms]);

  useEffect(() => {
    const convModelId = conversationDetailQuery.data?.conversation.aiProviderConfigId;
    if (selectedConversationId && convModelId) {
      setSelectedModelId(convModelId);
    } else if (!selectedModelId && defaultLlmId) {
      setSelectedModelId(defaultLlmId);
    }
  }, [
    selectedConversationId,
    conversationDetailQuery.data?.conversation.aiProviderConfigId,
    defaultLlmId,
    selectedModelId,
  ]);

  const modelOptions = useMemo(
    () =>
      llms.map((llm) => ({
        value: llm.id,
        label: `${llm.label ? `${llm.label} (${llm.model})` : llm.model} · ${llm.provider}${llm.isActive ? ' (Default)' : ''}`,
      })),
    [llms],
  );

  const visibleMessages = useMemo(() => {
    const raw = conversationDetailQuery.data?.messages ?? [];
    return raw.filter(
      (msg) => (msg.role === 'USER' || msg.role === 'ASSISTANT') && Boolean(msg.content),
    );
  }, [conversationDetailQuery.data?.messages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [visibleMessages.length, pendingUserMessage]);

  function selectConversation(id: string | null) {
    const next = new URLSearchParams(searchParams);
    if (id) {
      next.set('c', id);
    } else {
      next.delete('c');
      setSelectedModelId(defaultLlmId);
    }
    setSearchParams(next, { replace: true });
  }

  async function handleModelChange(nextModelId: string) {
    setSelectedModelId(nextModelId);
    const chosen = llms.find((item) => item.id === nextModelId);

    if (selectedConversationId && nextModelId) {
      try {
        await updateConversationMutation.mutateAsync({
          id: selectedConversationId,
          input: { aiProviderConfigId: nextModelId },
        });
        if (chosen) {
          showToast(`Switched model to ${chosen.label || chosen.model}`, 'info');
        }
      } catch (error) {
        showToast(
          error instanceof Error ? error.message : 'Could not switch model',
          'error',
        );
      }
    }
  }

  async function submitMessage() {
    const trimmed = prompt.trim();
    if (!trimmed || sendChatMutation.isPending) return;

    setPrompt('');
    setPendingUserMessage(trimmed);

    try {
      const response = await sendChatMutation.mutateAsync({
        message: trimmed,
        conversationId: selectedConversationId ?? undefined,
        aiProviderConfigId: selectedModelId || undefined,
      });

      if (!selectedConversationId) {
        selectConversation(response.conversationId);
      }
      if (response.executedTools.length > 0) {
        showToast(
          `Updated workspace (${response.executedTools.join(', ')})`,
          'success',
        );
      }
    } catch (error) {
      setPrompt(trimmed);
      showToast(
        error instanceof Error ? error.message : 'Assistant request failed',
        'error',
      );
    } finally {
      setPendingUserMessage(null);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitMessage();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void submitMessage();
    }
  }

  async function handleConfirmDelete() {
    if (!conversationToDelete) return;
    try {
      await deleteConversationMutation.mutateAsync(conversationToDelete.id);
      showToast(`Deleted "${conversationToDelete.title}"`, 'success');
      if (selectedConversationId === conversationToDelete.id) {
        selectConversation(null);
      }
      setConversationToDelete(null);
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Could not delete conversation',
        'error',
      );
    }
  }

  const conversations = conversationsQuery.data ?? [];
  const activeConversation = conversationDetailQuery.data?.conversation;
  const summary = conversationDetailQuery.data?.summary;

  return (
    <div className="flex h-[calc(100vh-8.5rem)] min-h-[540px] flex-col gap-4 lg:flex-row">
      {/* Conversations Sidebar */}
      <aside className="flex w-full shrink-0 flex-col rounded-2xl border border-border bg-surface-card p-4 lg:w-72">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold tracking-tight">Conversations</h2>
          <Button
            size="sm"
            leftIcon={<Plus size={14} />}
            onClick={() => selectConversation(null)}
          >
            New chat
          </Button>
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto pr-1">
          {conversationsQuery.isLoading && <Spinner label="Loading chats..." />}
          {conversationsQuery.isError && (
            <ErrorState
              message={conversationsQuery.error.message}
              onRetry={() => void conversationsQuery.refetch()}
            />
          )}
          {!conversationsQuery.isLoading &&
            !conversationsQuery.isError &&
            conversations.length === 0 && (
              <p className="py-6 text-center text-xs text-text-muted">
                No conversations yet. Send a message to start one.
              </p>
            )}

          {conversations.map((conv) => {
            const isSelected = conv.id === selectedConversationId;
            return (
              <div
                key={conv.id}
                className={`group flex items-center justify-between gap-1 rounded-xl px-2.5 py-2 text-sm transition ${
                  isSelected
                    ? 'bg-primary/15 text-primary-subtle'
                    : 'text-text-secondary hover:bg-surface-hover hover:text-text'
                }`}
              >
                <button
                  type="button"
                  onClick={() => selectConversation(conv.id)}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                >
                  <MessageSquare size={14} className="shrink-0 opacity-75" />
                  <span className="truncate text-xs font-medium">{conv.title}</span>
                </button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setConversationToDelete(conv)}
                  aria-label={`Delete ${conv.title}`}
                  className="!p-1 opacity-70 hover:bg-rose-500/10 hover:text-rose-500 group-hover:opacity-100 dark:hover:text-rose-300"
                >
                  <Trash2 size={13} />
                </Button>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Chat Workspace */}
      <section className="flex min-w-0 flex-1 flex-col rounded-2xl border border-border bg-surface-card">
        {/* Top bar with Model Selector */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3.5">
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold">
              {activeConversation?.title ?? 'New conversation'}
            </h1>
            <p className="text-xs text-text-muted">
              Ask questions or manage tasks with natural language.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {llms.length > 0 ? (
              <div className="w-64 sm:w-72">
                <Select
                  aria-label="Select LLM model"
                  options={modelOptions}
                  value={selectedModelId}
                  disabled={updateConversationMutation.isPending}
                  onChange={(event) => void handleModelChange(event.target.value)}
                />
              </div>
            ) : (
              <Link to="/llms/new">
                <Button variant="secondary" size="sm" leftIcon={<Cpu size={14} />}>
                  Configure LLM
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* Summary banner if conversation has a compacted summary */}
        {summary && (
          <div className="border-b border-border bg-surface-elevated/60 px-5 py-2.5 text-xs text-text-secondary">
            <span className="font-semibold text-primary-soft">Context summary: </span>
            {summary.summary}
          </div>
        )}

        {/* Messages Feed */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {selectedConversationId && conversationDetailQuery.isLoading && (
            <Spinner label="Loading conversation..." />
          )}

          {selectedConversationId && conversationDetailQuery.isError && (
            <ErrorState
              message={conversationDetailQuery.error.message}
              onRetry={() => void conversationDetailQuery.refetch()}
            />
          )}

          {!conversationDetailQuery.isLoading &&
            !conversationDetailQuery.isError &&
            visibleMessages.length === 0 &&
            !pendingUserMessage && (
              <EmptyState
                icon={<Bot size={24} />}
                title="Start a conversation"
                description={
                  llms.length > 0
                    ? 'Ask your assistant to plan your day, summarize tasks, or create new ones.'
                    : 'Add an LLM configuration first to start chatting.'
                }
                action={
                  llms.length === 0 ? (
                    <Link to="/llms/new">
                      <Button size="sm" leftIcon={<Cpu size={14} />}>
                        Add LLM
                      </Button>
                    </Link>
                  ) : undefined
                }
              />
            )}

          {visibleMessages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-xl px-4 py-3 text-sm ${
                msg.role === 'USER'
                  ? 'ml-8 bg-primary/15 text-text'
                  : 'mr-8 border border-border bg-surface-hover text-text'
              }`}
            >
              <div className="mb-1 flex items-center justify-between gap-2 text-xs text-text-muted">
                <span className="flex items-center gap-1.5 font-semibold uppercase tracking-wide">
                  {msg.role === 'ASSISTANT' && <Sparkles size={12} />}
                  {msg.role === 'USER' ? 'You' : 'Assistant'}
                </span>
                {msg.role === 'ASSISTANT' && msg.model && (
                  <span className="font-mono text-[11px]">{msg.model}</span>
                )}
              </div>
              <p className="whitespace-pre-wrap break-words">{msg.content}</p>
            </div>
          ))}

          {pendingUserMessage && (
            <>
              <div className="ml-8 rounded-xl bg-primary/15 px-4 py-3 text-sm text-text">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-text-muted">
                  You
                </p>
                <p className="whitespace-pre-wrap break-words">{pendingUserMessage}</p>
              </div>
              <div className="mr-8 rounded-xl border border-border bg-surface-hover px-4 py-3 text-sm text-text-muted">
                <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide">
                  <Sparkles size={12} />
                  Assistant
                </p>
                <p className="animate-pulse">Thinking...</p>
              </div>
            </>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Message Input */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-border p-4"
        >
          <div className="flex items-end gap-3">
            <div className="flex-1">
              <Textarea
                aria-label="Message"
                rows={2}
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  llms.length > 0
                    ? 'Ask your assistant... (Enter to send, Shift+Enter for new line)'
                    : 'Configure an LLM first to send messages...'
                }
                disabled={llms.length === 0 || sendChatMutation.isPending}
              />
            </div>
            <Button
              type="submit"
              loading={sendChatMutation.isPending}
              disabled={llms.length === 0 || !prompt.trim()}
              leftIcon={<Send size={15} />}
            >
              Send
            </Button>
          </div>
        </form>
      </section>

      <ConfirmDialog
        open={Boolean(conversationToDelete)}
        title="Delete conversation"
        message={
          conversationToDelete
            ? `Delete "${conversationToDelete.title}"? This will remove all messages in this thread.`
            : ''
        }
        isLoading={deleteConversationMutation.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConversationToDelete(null)}
      />
    </div>
  );
}
