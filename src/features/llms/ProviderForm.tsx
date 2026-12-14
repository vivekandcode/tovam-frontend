import { useEffect, useMemo, useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Eye, EyeOff, PlugZap, XCircle } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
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
import type { DiscoveredModel, ProviderModelSelection } from '../../types/llm';
import { MultiModelSelector } from './MultiModelSelector';
import { apiFormatValues, providerValues } from './schema';
import {
  useAiProviders,
  useDiscoverModels,
  useDiscoverProviderModelsById,
  useTestLlmConnection,
} from './useLlms';

function buildProviderFormSchema(
  mode: 'create' | 'edit',
  requiresApiKey: boolean,
) {
  return z.object({
    provider: z.enum(providerValues, {
      message: 'Provider is required',
    }),
    label: z
      .string()
      .trim()
      .max(100, 'Label must be 100 characters or fewer')
      .optional()
      .or(z.literal('')),
    apiKey: z
      .string()
      .trim()
      .max(512, 'API key must be 512 characters or fewer')
      .refine(
        (value) => {
          if (mode === 'create' && requiresApiKey) {
            return value.length >= 8;
          }
          if (value.length > 0) {
            return value.length >= 8;
          }
          return true;
        },
        { message: 'API key must be at least 8 characters' },
      ),
    baseUrl: z
      .string()
      .trim()
      .max(255, 'Base URL must be 255 characters or fewer')
      .refine(
        (value) => {
          if (!value) return true;
          try {
            const parsed = new URL(value);
            return parsed.protocol === 'http:' || parsed.protocol === 'https:';
          } catch {
            return false;
          }
        },
        { message: 'Base URL must be a valid http:// or https:// URL' },
      )
      .optional()
      .or(z.literal('')),
    apiFormat: z.enum(apiFormatValues),
    isEnabled: z.boolean(),
  });
}

export interface ProviderFormSubmitValues {
  provider: (typeof providerValues)[number];
  label?: string;
  apiKey: string;
  baseUrl?: string;
  apiFormat: (typeof apiFormatValues)[number];
  isEnabled: boolean;
  models: ProviderModelSelection[];
}

export interface ProviderFormProps {
  mode: 'create' | 'edit';
  providerId?: string;
  defaultValues?: Partial<Omit<ProviderFormSubmitValues, 'apiKey'>>;
  keyHint?: string;
  isSubmitting?: boolean;
  serverError?: Error | null;
  onSubmit: (values: ProviderFormSubmitValues) => void | Promise<void>;
  onCancel: () => void;
}

const allApiFormatOptions = [
  { label: 'OpenAI Compatible', value: 'OPENAI_COMPATIBLE' },
  { label: 'Gemini Native', value: 'GEMINI' },
  { label: 'Anthropic Native', value: 'ANTHROPIC' },
];

export function ProviderForm({
  mode,
  providerId,
  defaultValues,
  keyHint,
  isSubmitting = false,
  serverError,
  onSubmit,
  onCancel,
}: ProviderFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [showApiKey, setShowApiKey] = useState(false);
  const [selectedModels, setSelectedModels] = useState<ProviderModelSelection[]>(
    defaultValues?.models ?? [],
  );
  const [modelsError, setModelsError] = useState<string | undefined>(undefined);
  const [discoveredModels, setDiscoveredModels] = useState<DiscoveredModel[]>([]);
  const [discoveryError, setDiscoveryError] = useState<string | null>(null);
  const [connectionFeedback, setConnectionFeedback] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  const providersQuery = useAiProviders();
  const discoverMutation = useDiscoverModels();
  const discoverByIdMutation = useDiscoverProviderModelsById();
  const testConnectionMutation = useTestLlmConnection();

  const providers = providersQuery.data ?? [];
  const [selectedProviderKey, setSelectedProviderKey] = useState<
    (typeof providerValues)[number]
  >(defaultValues?.provider ?? 'groq');

  const activeProviderMeta = useMemo(
    () => providers.find((p) => p.provider === selectedProviderKey),
    [providers, selectedProviderKey],
  );

  const requiresApiKey = activeProviderMeta?.requiresApiKey ?? true;
  const schema = useMemo(
    () => buildProviderFormSchema(mode, requiresApiKey),
    [mode, requiresApiKey],
  );

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    watch,
    resetField,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    defaultValues: {
      provider: defaultValues?.provider ?? ('groq' as const),
      label: defaultValues?.label ?? '',
      apiKey: '',
      baseUrl: defaultValues?.baseUrl ?? '',
      apiFormat: defaultValues?.apiFormat ?? ('OPENAI_COMPATIBLE' as const),
      isEnabled: defaultValues?.isEnabled ?? true,
    },
  });

  const watchedProvider = watch('provider');
  const watchedApiKey = watch('apiKey');
  const watchedBaseUrl = watch('baseUrl');

  useEffect(() => {
    setSelectedProviderKey(watchedProvider);
  }, [watchedProvider]);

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
          field === 'apiKey' ||
          field === 'baseUrl' ||
          field === 'apiFormat' ||
          field === 'isEnabled'
        ) {
          setError(field, { type: 'server', message });
        }
      }
      requestAnimationFrame(() => scrollToFirstError(formRef.current));
    }
  }, [serverError, setError]);

  function handleProviderChange(nextProvider: (typeof providerValues)[number]) {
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
      setSelectedModels([]);
    }
  }

  async function handleFetchModels() {
    setDiscoveryError(null);
    setConnectionFeedback(null);

    try {
      let models: DiscoveredModel[];
      if (mode === 'edit' && providerId && !watchedApiKey.trim()) {
        models = await discoverByIdMutation.mutateAsync(providerId);
      } else {
        if (requiresApiKey && !watchedApiKey.trim()) {
          setDiscoveryError('Enter your API key first to fetch available models.');
          return;
        }
        models = await discoverMutation.mutateAsync({
          provider: watchedProvider,
          apiKey: watchedApiKey.trim() || undefined,
          baseUrl: watchedBaseUrl?.trim() || undefined,
        });
      }
      setDiscoveredModels(models);
      if (models.length === 0) {
        setDiscoveryError(
          'No models returned by this provider. Add model IDs manually below.',
        );
      }
    } catch (error) {
      setDiscoveryError(
        error instanceof Error ? error.message : 'Failed to discover models.',
      );
    }
  }

  async function handleTestConnection() {
    setConnectionFeedback(null);
    const firstModel = selectedModels[0]?.model;

    if (requiresApiKey && !watchedApiKey.trim()) {
      setConnectionFeedback({
        success: false,
        message: 'Enter an API key to test the connection.',
      });
      return;
    }
    if (!firstModel) {
      setConnectionFeedback({
        success: false,
        message: 'Select or add at least one model to test the connection.',
      });
      return;
    }

    try {
      const result = await testConnectionMutation.mutateAsync({
        provider: watchedProvider,
        apiKey: watchedApiKey.trim() || undefined,
        baseUrl: watchedBaseUrl?.trim() || undefined,
        model: firstModel,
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
    allowedFormats.includes(opt.value as (typeof apiFormatValues)[number]),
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
          if (selectedModels.length === 0) {
            setModelsError('Select or add at least one model for this provider.');
            return;
          }
          setModelsError(undefined);
          await onSubmit({
            ...values,
            models: selectedModels,
          });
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
          onChange={(val) =>
            handleProviderChange(val as (typeof providerValues)[number])
          }
        />

        <Select
          label="API Format"
          required
          options={apiFormatOptions}
          disabled={isApiFormatReadOnly}
          value={watch('apiFormat')}
          onChange={(val) =>
            setValue('apiFormat', val as (typeof apiFormatValues)[number])
          }
          helperText={
            isApiFormatReadOnly
              ? 'Automatically set by the selected provider.'
              : 'Choose the API format supported by this provider.'
          }
          error={errors.apiFormat?.message}
        />
      </div>

      <Input
        label="Provider Label"
        maxLength={100}
        placeholder="e.g. Free Groq Account, Personal Gemini"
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
                ? 'Encrypted at rest. Leave blank to keep existing key.'
                : 'Encrypted at rest on the server and shared across all models under this provider.'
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

      <MultiModelSelector
        selectedModels={selectedModels}
        onChange={(models) => {
          setSelectedModels(models);
          if (models.length > 0) setModelsError(undefined);
        }}
        discoveredModels={discoveredModels}
        supportsDiscovery={activeProviderMeta?.supportsModelDiscovery ?? true}
        isDiscovering={
          discoverMutation.isPending || discoverByIdMutation.isPending
        }
        discoveryError={discoveryError}
        onFetchModels={() => void handleFetchModels()}
        error={modelsError}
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
        label="Enable provider"
        description="Disabled providers will not be used in chat or the fallback chain."
        {...register('isEnabled')}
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
            {mode === 'create' ? 'Save Provider' : 'Save changes'}
          </Button>
        </div>
      </div>
    </form>
  );
}

