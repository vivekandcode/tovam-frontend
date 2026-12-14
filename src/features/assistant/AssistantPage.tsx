import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';
import {
  AudioLines,
  Bot,
  Cpu,
  MessageSquare,
  Mic,
  Plus,
  Send,
  Sparkles,
  Square,
  Trash2,
} from 'lucide-react';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  MarkdownMessage,
  Select,
  Spinner,
  Textarea,
  useToast,
} from '../../components/common';
import type { Conversation } from '../../types/assistant';
import { QuotaProgressCircle } from '../llms/QuotaProgressCircle';
import { getPrimaryRemainingPercentage } from '../llms/quota.utils';
import { useLlms } from '../llms/useLlms';
import {
  conversationKeys,
} from './assistant.api';
import {
  useConversation,
  useConversations,
  useDeleteConversation,
  useSendAiChat,
  useStreamAiChat,
} from './useAssistant';
import { useVoiceInput } from './useVoiceInput';
import { VoiceTalkModal } from './VoiceTalkModal';

export function AssistantPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const streamConversationIdRef = useRef<string | null>(null);

  const selectedConversationId = searchParams.get('c');
  const [prompt, setPrompt] = useState('');
  const [pendingUserMessage, setPendingUserMessage] = useState<string | null>(null);
  const [streamingReply, setStreamingReply] = useState('');
  const [streamingStatus, setStreamingStatus] = useState<string | null>(null);
  const [streamingModel, setStreamingModel] = useState<string | null>(null);
  const [temporaryModelId, setTemporaryModelId] = useState<string | null>(null);
  const [conversationToDelete, setConversationToDelete] = useState<Conversation | null>(null);
  const [voiceTalkOpen, setVoiceTalkOpen] = useState(false);

  const conversationsQuery = useConversations();
  const conversationDetailQuery = useConversation(selectedConversationId);
  const llmsQuery = useLlms();

  const sendChatMutation = useStreamAiChat();
  const voiceChatMutation = useSendAiChat();
  const deleteConversationMutation = useDeleteConversation();

  const llms = llmsQuery.data ?? [];
  const enabledQueueLlms = useMemo(
    () =>
      llms
        .filter((llm) => llm.isEnabled && llm.providerEnabled)
        .slice()
        .sort((a, b) => a.priority - b.priority),
    [llms],
  );
  const topQueueModelId = enabledQueueLlms[0]?.id ?? '';
  const selectedModelId =
    temporaryModelId && enabledQueueLlms.some((item) => item.id === temporaryModelId)
      ? temporaryModelId
      : topQueueModelId;
  const hasWhisperProvider = useMemo(
    () => llms.some((item) => item.provider === 'groq' || item.provider === 'openai'),
    [llms],
  );

  const dictation = useVoiceInput({
    hasWhisperProvider,
    aiProviderConfigId: selectedModelId || undefined,
    onTranscript: (text) => {
      setPrompt((prev) => (prev.trim() ? `${prev.trim()} ${text}` : text));
    },
    onError: (message) => showToast(message, 'error'),
    onFallbackNotice: (reason) => showToast(reason, 'info'),
  });
  useEffect(() => {
    setTemporaryModelId(null);
  }, [selectedConversationId]);

  const modelOptions = useMemo(
    () =>
      enabledQueueLlms.map((llm, index) => ({
        value: llm.id,
        label: `#${index + 1} ${llm.displayName || llm.model} · ${llm.providerLabel || llm.provider}${
          index === 0 ? ' (Queue Top)' : ''
        }`,
      })),
    [enabledQueueLlms],
  );

  const visibleMessages = useMemo(() => {
    const raw = conversationDetailQuery.data?.messages ?? [];
    return raw.filter(
      (msg) => (msg.role === 'USER' || msg.role === 'ASSISTANT') && Boolean(msg.content),
    );
  }, [conversationDetailQuery.data?.messages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [visibleMessages.length, pendingUserMessage, streamingReply]);

  function selectConversation(id: string | null) {
    const next = new URLSearchParams(searchParams);
    if (id) {
      next.set('c', id);
    } else {
      next.delete('c');
    }
    setTemporaryModelId(null);
    setSearchParams(next, { replace: true });
  }

  function handleModelChange(nextModelId: string) {
    const isQueueTop = !nextModelId || nextModelId === topQueueModelId;
    setTemporaryModelId(isQueueTop ? null : nextModelId);
    const chosen = enabledQueueLlms.find((item) => item.id === nextModelId);
    if (chosen) {
      showToast(
        isQueueTop
          ? `Using fallback queue (${chosen.displayName || chosen.model} first)`
          : `Temporarily using ${chosen.displayName || chosen.model} for this chat`,
        'info',
      );
    }
  }

  function handleCancelStream() {
    abortControllerRef.current?.abort();
  }

  async function submitMessage() {
    const trimmed = prompt.trim();
    if (!trimmed || sendChatMutation.isPending) return;

    const controller = new AbortController();
    abortControllerRef.current = controller;
    streamConversationIdRef.current = selectedConversationId;

    setPrompt('');
    setPendingUserMessage(trimmed);
    setStreamingReply('');
    setStreamingStatus(null);
    setStreamingModel(null);

    try {
      const response = await sendChatMutation.mutateAsync({
        input: {
          message: trimmed,
          conversationId: selectedConversationId ?? undefined,
          aiModelId: temporaryModelId || undefined,
        },
        handlers: {
          signal: controller.signal,
          onMeta: (meta) => {
            setStreamingModel(meta.model);
            streamConversationIdRef.current = meta.conversationId;
          },
          onStatus: (tool) => {
            setStreamingStatus(`Running ${tool}...`);
          },
          onDelta: (delta) => {
            setStreamingStatus(null);
            setStreamingReply((prev) => prev + delta);
          },
        },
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
      const wasAborted =
        controller.signal.aborted ||
        (error instanceof DOMException && error.name === 'AbortError');
      if (wasAborted) {
        const targetConversationId =
          selectedConversationId ?? streamConversationIdRef.current;
        if (!selectedConversationId && targetConversationId) {
          selectConversation(targetConversationId);
        }
        // Give the backend a moment to finish persisting the partial assistant reply.
        await new Promise((resolve) => setTimeout(resolve, 150));
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: conversationKeys.lists() }),
          ...(targetConversationId
            ? [
                queryClient.invalidateQueries({
                  queryKey: conversationKeys.detail(targetConversationId),
                }),
              ]
            : []),
        ]);
      } else {
        setPrompt(trimmed);
        showToast(
          error instanceof Error ? error.message : 'Assistant request failed',
          'error',
        );
      }
    } finally {
      abortControllerRef.current = null;
      setPendingUserMessage(null);
      setStreamingReply('');
      setStreamingStatus(null);
      setStreamingModel(null);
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
  const selectedLlm = useMemo(
    () => llms.find((item) => item.id === selectedModelId) ?? null,
    [llms, selectedModelId],
  );
  const selectedRemainingPct = selectedLlm
    ? getPrimaryRemainingPercentage(selectedLlm.quotaSnapshot)
    : null;

  return (
    <div className="flex h-[calc(100dvh-5rem)] min-h-[480px] flex-col gap-2.5 sm:h-[calc(100vh-8.5rem)] sm:gap-4 lg:flex-row">
      {/* Conversations Sidebar */}
      <aside className="flex max-h-40 w-full shrink-0 flex-col rounded-xl border border-border bg-surface-card p-2.5 sm:p-4 lg:max-h-none lg:w-72 lg:rounded-2xl">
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
                className={`group flex items-center justify-between gap-1 rounded-xl px-2.5 py-2 text-sm transition ${isSelected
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
      <section className="flex min-h-0 min-w-0 flex-1 flex-col sm:rounded-2xl sm:border sm:border-border sm:bg-surface-card">
        {/* Top bar with Model Selector */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-2 py-2 sm:gap-3 sm:px-5 sm:py-3.5">
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold">
              {activeConversation?.title ?? 'New conversation'}
            </h1>
            <p className="hidden text-xs text-text-muted sm:block">
              Ask questions or manage tasks with natural language.
            </p>
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto">
            {llms.length > 0 && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                leftIcon={<AudioLines size={15} />}
                onClick={() => setVoiceTalkOpen(true)}
              >
                Voice Talk
              </Button>
            )}
            {llms.length > 0 ? (
              <div className="w-full sm:w-72">
                <Select
                  aria-label="Select LLM model"
                  options={modelOptions}
                  value={selectedModelId}
                  onChange={handleModelChange}
                />
              </div>
            ) : (
              <Link to="/llm-providers/new">
                <Button variant="secondary" size="sm" leftIcon={<Cpu size={14} />}>
                  Configure Provider
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* Summary banner if conversation has a compacted summary */}
        {summary && (
          <div className="border-b border-border bg-surface-elevated/60 px-2.5 py-2 text-xs text-text-secondary sm:px-5 sm:py-2.5">
            <span className="font-semibold text-primary-soft">Context summary: </span>
            {summary.summary}
          </div>
        )}

        {/* Messages Feed */}
        <div className="flex-1 space-y-3 overflow-y-auto px-1 py-2.5 sm:space-y-4 sm:p-5">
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
                    <Link to="/llm-providers/new">
                      <Button size="sm" leftIcon={<Cpu size={14} />}>
                        Add Provider
                      </Button>
                    </Link>
                  ) : undefined
                }
              />
            )}

          {visibleMessages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-xl px-3 py-2.5 text-sm sm:px-4 sm:py-3 ${msg.role === 'USER'
                ? 'ml-4 bg-primary/15 text-text sm:ml-8'
                : 'mr-2 border border-border bg-surface-hover text-text sm:mr-8'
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
              {msg.role === 'ASSISTANT' ? (
                <MarkdownMessage content={msg.content ?? ''} />
              ) : (
                <p className="whitespace-pre-wrap break-words">{msg.content}</p>
              )}
            </div>
          ))}

          {pendingUserMessage && (
            <>
              <div className="ml-4 rounded-xl bg-primary/15 px-3 py-2.5 text-sm text-text sm:ml-8 sm:px-4 sm:py-3">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-text-muted">
                  You
                </p>
                <p className="whitespace-pre-wrap break-words">{pendingUserMessage}</p>
              </div>
              <div className="mr-2 rounded-xl border border-border bg-surface-hover px-3 py-2.5 text-sm text-text sm:mr-8 sm:px-4 sm:py-3">
                <div className="mb-1 flex items-center justify-between gap-2 text-xs text-text-muted">
                  <span className="flex items-center gap-1.5 font-semibold uppercase tracking-wide">
                    <Sparkles size={12} />
                    Assistant
                  </span>
                  {streamingModel && (
                    <span className="font-mono text-[11px]">{streamingModel}</span>
                  )}
                </div>
                {streamingReply ? (
                  <div>
                    <MarkdownMessage content={streamingReply} />
                    <span
                      aria-hidden="true"
                      className="mt-1 inline-block h-3.5 w-1.5 animate-pulse rounded-sm bg-primary align-middle"
                    />
                  </div>
                ) : (
                  <p className="animate-pulse text-text-muted">
                    {streamingStatus ?? 'Thinking...'}
                  </p>
                )}
              </div>
            </>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Message Input */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-border px-1 pt-2.5 pb-1 sm:p-4"
        >
          <div className="flex items-end gap-2 sm:gap-3">
            <div className="min-w-0 flex-1">
              <Textarea
                aria-label="Message"
                rows={1}
                autoResize
                maxRows={10}
                resizable={false}
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  llms.length > 0
                    ? `Ask your assistant... ${selectedLlm?.model ? "(" + selectedLlm?.model + ")" : ""} `
                    : 'Configure an LLM first to send messages...'
                }
                disabled={llms.length === 0 || sendChatMutation.isPending}
              />
            </div>
            <div className="flex h-[42px] shrink-0 items-center">
              <QuotaProgressCircle
                percentage={selectedRemainingPct}
                size={36}
                strokeWidth={2.5}
              />
            </div>
            {dictation.isSupported && (
              <Button
                type="button"
                variant={dictation.isRecording ? 'danger' : 'secondary'}
                aria-label={
                  dictation.isRecording
                    ? 'Stop voice input'
                    : 'Start voice input'
                }
                title={
                  dictation.isRecording
                    ? 'Stop recording'
                    : dictation.activeEngine === 'llm'
                      ? 'Voice input (LLM Whisper)'
                      : 'Voice input (Web Speech API)'
                }
                loading={dictation.isTranscribing}
                disabled={llms.length === 0 || sendChatMutation.isPending}
                onClick={() =>
                  dictation.isRecording
                    ? dictation.stopRecording()
                    : dictation.startRecording()
                }
                className="h-[42px] w-[42px] shrink-0 px-0 py-0"
              >
                {dictation.isRecording ? <Square size={18} /> : <Mic size={20} />}
              </Button>
            )}
            {sendChatMutation.isPending ? (
              <Button
                type="button"
                variant="danger"
                aria-label="Cancel response"
                onClick={handleCancelStream}
                leftIcon={<Square size={14} className="fill-current" />}
                className="h-[42px] shrink-0 gap-0 px-3 sm:gap-2 sm:px-4"
              >
                <span className="hidden sm:inline">Cancel</span>
              </Button>
            ) : (
              <Button
                type="submit"
                aria-label="Send message"
                disabled={llms.length === 0 || !prompt.trim()}
                leftIcon={<Send size={15} />}
                className="h-[42px] shrink-0 gap-0 px-3 sm:gap-2 sm:px-4"
              >
                <span className="hidden sm:inline">Send</span>
              </Button>
            )}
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

      <VoiceTalkModal
        open={voiceTalkOpen}
        onClose={() => setVoiceTalkOpen(false)}
        hasWhisperProvider={hasWhisperProvider}
        aiProviderConfigId={selectedModelId || undefined}
        onSendMessage={async (text) => {
          const response = await voiceChatMutation.mutateAsync({
            message: text,
            conversationId: selectedConversationId ?? undefined,
            aiModelId: temporaryModelId || undefined,
          });
          if (!selectedConversationId && response.conversationId) {
            selectConversation(response.conversationId);
          }
          return response;
        }}
      />
    </div>
  );
}
