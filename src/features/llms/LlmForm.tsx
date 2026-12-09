import { useEffect, useMemo, useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Eye, EyeOff, PlugZap, XCircle } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import {
  Button,
  Checkbox,
  ErrorState,
  Input,
  Select,
  Spinner,
  scrollToFirstError,
} from '../../components/common';
import { ApiError } from '../../lib/api';
import type { DiscoveredModel } from '../../types/llm';
import { ModelSelector } from './ModelSelector';
import { buildLlmFormSchema, type LlmFormValues } from './schema';
import {
  useAiProviders,
  useDiscoverModels,
  useTestLlmConnection,
} from './useLlms';

export interface LlmFormProps {
  mode: 'create' | 'edit';
  defaultValues?: Partial<LlmFormValues>;
  keyHint?: string;
  isSubmitting?: boolean;
  serverError?: Error | null;
  onSubmit: (values: LlmFormValues) => void | Promise<void>;
  onCancel: () => void;
}

const allApiFormatOptions = [
  { label: 'OpenAI Compatible', value: 'OPENAI_COMPATIBLE' },
  { label: 'Gemini Native', value: 'GEMINI' },
  { label: 'Anthropic Native', value: 'ANTHROPIC' },
];

export function LlmForm({
  mode,
  defaultValues,
  keyHint,
  isSubmitting = false,
  serverError,
  onSubmit,
  onCancel,
}: LlmFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [showApiKey, setShowApiKey] = useState(false);
  const [discoveredModels, setDiscoveredModels] = useState<DiscoveredModel[]>([]);
  const [discoveryError, setDiscoveryError] = useState<string | null>(null);
  const [connectionFeedback, setConnectionFeedback] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  const providersQuery = useAiProviders();
  const discoverMutation = useDiscoverModels();
  const testConnectionMutation = useTestLlmConnection();

  const providers = providersQuery.data ?? [];

  const [selectedProviderKey, setSelectedProviderKey] = useState<
    LlmFormValues['provider']
  >(defaultValues?.provider ?? 'gemini');

  const activeProviderMeta = useMemo(
    () => providers.find((p) => p.provider === selectedProviderKey),
    [providers, selectedProviderKey],
  );

  const requiresApiKey = activeProviderMeta?.requiresApiKey ?? true;

  const schema = useMemo(
    () => buildLlmFormSchema(mode, requiresApiKey),
    [mode, requiresApiKey],
  );

  const {
    control,
    register,
    handleSubmit,
    setError,
    setValue,
    watch,
    resetField,
    formState: { errors },
  } = useForm<LlmFormValues>({
    resolver: zodResolver(schema),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    defaultValues: {
      provider: defaultValues?.provider ?? 'gemini',
      label: defaultValues?.label ?? '',
      model: defaultValues?.model ?? '',
      apiKey: '',
      baseUrl: defaultValues?.baseUrl ?? '',
      apiFormat: defaultValues?.apiFormat ?? 'OPENAI_COMPATIBLE',
      isActive: defaultValues?.isActive ?? false,
    },
  });

  const watchedProvider = watch('provider');
  const watchedModel = watch('model');
  const watchedApiKey = watch('apiKey');
  const watchedBaseUrl = watch('baseUrl');

  useEffect(() => {
    setSelectedProviderKey(watchedProvider);
  }, [watchedProvider]);

  // Auto-populate defaults when providers load in create mode
  useEffect(() => {
    if (mode === 'create' && activeProviderMeta && !watchedBaseUrl) {
      setValue('baseUrl', activeProviderMeta.defaultBaseUrl);
      setValue('apiFormat', activeProviderMeta.apiFormat);
    }
  }, [mode, activeProviderMeta, watchedBaseUrl, setValue]);

  useEffect(() => {
    if (serverError instanceof ApiError && serverError.fieldErrors) {
      for (const [field, message] of Object.entries(serverError.fieldErrors)) {
        if (
          field === 'provider' ||
          field === 'label' ||
          field === 'model' ||
          field === 'apiKey' ||
          field === 'baseUrl' ||
          field === 'apiFormat' ||
          field === 'isActive'
        ) {
          setError(field, { type: 'server', message });
        }
      }
      requestAnimationFrame(() => scrollToFirstError(formRef.current));
    }
  }, [serverError, setError]);

  function handleProviderChange(nextProvider: LlmFormValues['provider']) {
    setValue('provider', nextProvider, { shouldValidate: true });
    setSelectedProviderKey(nextProvider);
    setDiscoveredModels([]);
    setDiscoveryError(null);
    setConnectionFeedback(null);

    const meta = providers.find((p) => p.provider === nextProvider);
    if (meta) {
      setValue('apiFormat', meta.apiFormat);
      setValue('baseUrl', meta.defaultBaseUrl);
    }
    if (mode === 'create') {
      setValue('model', '');
    }
  }

  async function handleFetchModels() {
    setDiscoveryError(null);
    setConnectionFeedback(null);

    if (requiresApiKey && !watchedApiKey.trim()) {
      setDiscoveryError('Enter your API key first to fetch available models.');
      return;
    }

    try {
      const models = await discoverMutation.mutateAsync({
        provider: watchedProvider,
        apiKey: watchedApiKey.trim() || undefined,
        baseUrl: watchedBaseUrl?.trim() || undefined,
      });
      setDiscoveredModels(models);
      if (models.length === 0) {
        setDiscoveryError('No models returned by this provider. Enter a model ID manually.');
      }
    } catch (error) {
      setDiscoveryError(
        error instanceof Error ? error.message : 'Failed to discover models.',
      );
    }
  }

  async function handleTestConnection() {
    setConnectionFeedback(null);

    if (requiresApiKey && !watchedApiKey.trim()) {
      setConnectionFeedback({
        success: false,
        message: 'Enter an API key to test the connection.',
      });
      return;
    }

    if (!watchedModel.trim()) {
      setConnectionFeedback({
        success: false,
        message: 'Select or enter a model ID before testing the connection.',
      });
      return;
    }

    try {
      const result = await testConnectionMutation.mutateAsync({
        provider: watchedProvider,
        apiKey: watchedApiKey.trim() || undefined,
        baseUrl: watchedBaseUrl?.trim() || undefined,
        model: watchedModel.trim(),
      });
      setConnectionFeedback(result);
    } catch (error) {
      setConnectionFeedback({
        success: false,
        message:
          error instanceof Error ? error.message : 'Connection test failed.',
      });
    }
  }

  if (providersQuery.isLoading) {
    return <Spinner label="Loading AI providers..." />;
  }

  if (providersQuery.isError) {
    return (
      <ErrorState
        message={`Could not load AI providers: ${providersQuery.error.message}`}
        onRetry={() => void providersQuery.refetch()}
      />
    );
  }

  const providerOptions = providers.map((p) => ({
    label: p.name,
    value: p.provider,
  }));

  const allowedFormats = activeProviderMeta?.supportedApiFormats ?? [
    'OPENAI_COMPATIBLE',
  ];
  const apiFormatOptions = allApiFormatOptions.filter((opt) =>
    allowedFormats.includes(opt.value as LlmFormValues['apiFormat']),
  );
  const isApiFormatReadOnly = apiFormatOptions.length <= 1;

  const unmappedServerError =
    serverError && !(serverError instanceof ApiError && serverError.fieldErrors)
      ? serverError.message
      : null;

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={handleSubmit(
        async (values) => {
          await onSubmit(values);
          resetField('apiKey');
        },
        () => {
          requestAnimationFrame(() => scrollToFirstError(formRef.current));
        },
      )}
      className="space-y-5"
    >
      {unmappedServerError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-600 dark:text-rose-200"
        >
          {unmappedServerError}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Provider"
          required
          options={providerOptions}
          error={errors.provider?.message}
          value={watchedProvider}
          onChange={(value) =>
            handleProviderChange(value as LlmFormValues['provider'])
          }
        />

        <Controller
          control={control}
          name="apiFormat"
          render={({ field }) => (
            <Select
              label="API Format"
              required
              options={apiFormatOptions}
              disabled={isApiFormatReadOnly}
              helperText={
                isApiFormatReadOnly
                  ? 'Automatically set by the selected provider.'
                  : 'Choose the API format supported by this provider.'
              }
              error={errors.apiFormat?.message}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
            />
          )}
        />
      </div>

      <Input
        label="Label"
        maxLength={100}
        placeholder="e.g. My Personal Gemini, Fast Coding Model"
        error={errors.label?.message}
        {...register('label')}
      />

      <div className="relative">
        <Input
          label="API Key"
          type={showApiKey ? 'text' : 'password'}
          required={mode === 'create' && requiresApiKey}
          autoComplete="new-password"
          maxLength={512}
          placeholder={
            !requiresApiKey
              ? 'Optional for Ollama Local'
              : mode === 'edit'
                ? `Leave blank to keep current key${keyHint ? ` (${keyHint})` : ''}`
                : 'Paste your provider API key (min 8 characters)'
          }
          helperText={
            !requiresApiKey
              ? 'API key is optional for local Ollama instances.'
              : mode === 'edit'
                ? 'Encrypted at rest on the server. Enter a new key only if rotating credentials.'
                : 'Encrypted at rest on the server and never stored in browser storage.'
          }
          error={errors.apiKey?.message}
          className="pr-11"
          {...register('apiKey')}
        />
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowApiKey((prev) => !prev)}
          aria-label={showApiKey ? 'Hide API key' : 'Show API key'}
          className="absolute top-8 right-2 !p-1.5"
        >
          {showApiKey ? <EyeOff size={15} /> : <Eye size={15} />}
        </Button>
      </div>

      <Input
        label="Base URL"
        type="url"
        maxLength={255}
        disabled={activeProviderMeta ? !activeProviderMeta.allowsCustomBaseUrl : false}
        placeholder={activeProviderMeta?.defaultBaseUrl ?? 'https://api.openai.com/v1'}
        helperText={
          activeProviderMeta
            ? `Default: ${activeProviderMeta.defaultBaseUrl}`
            : undefined
        }
        error={errors.baseUrl?.message}
        {...register('baseUrl')}
      />

      <ModelSelector
        value={watchedModel}
        onChange={(modelId) => setValue('model', modelId, { shouldValidate: true })}
        models={discoveredModels}
        supportsDiscovery={activeProviderMeta?.supportsModelDiscovery ?? true}
        isDiscovering={discoverMutation.isPending}
        discoveryError={discoveryError}
        onFetchModels={() => void handleFetchModels()}
        error={errors.model?.message}
      />

      {connectionFeedback && (
        <div
          role="status"
          className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm ${
            connectionFeedback.success
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-200'
          }`}
        >
          {connectionFeedback.success ? (
            <CheckCircle2 size={16} className="shrink-0" />
          ) : (
            <XCircle size={16} className="shrink-0" />
          )}
          <span>{connectionFeedback.message}</span>
        </div>
      )}

      <Checkbox
        label="Set as active LLM"
        description="Use this configuration as the default model for AI assistant conversations."
        error={errors.isActive?.message}
        {...register('isActive')}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <Button
          variant="secondary"
          loading={testConnectionMutation.isPending}
          disabled={isSubmitting}
          onClick={() => void handleTestConnection()}
          leftIcon={<PlugZap size={15} />}
        >
          Test Connection
        </Button>

        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            {mode === 'create' ? 'Save LLM' : 'Save changes'}
          </Button>
        </div>
      </div>
    </form>
  );
}
