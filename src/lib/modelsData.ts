export interface AIProvider {
  id: string;
  name: string;
  modelsCount: number;
  tierRange: string;
  freeTier: string;
  envVar: string;
  models: AIModel[];
}

export interface AIModel {
  id: string;
  name: string;
  tier: 'S+' | 'S' | 'A+' | 'A' | 'A-' | 'B+' | 'B' | 'C';
  bench: string;
  context: string;
}

export const PROVIDERS: AIProvider[] = [
  {
    id: "nvidia",
    name: "NVIDIA NIM",
    modelsCount: 46,
    tierRange: "S+ → C",
    freeTier: "~40 RPM",
    envVar: "NVIDIA_API_KEY",
    models: [
      { id: "nv-llama-3.3-70b", name: "Llama 3.3 70B", tier: "S+", bench: "72.4%", context: "128k" },
      { id: "nv-mistral-large", name: "Mistral Large", tier: "S", bench: "68.2%", context: "32k" },
      { id: "nv-qwen-2.5-72b", name: "Qwen 2.5 72B", tier: "S+", bench: "74.1%", context: "128k" }
    ]
  },
  {
    id: "groq",
    name: "Groq",
    modelsCount: 8,
    tierRange: "S → B",
    freeTier: "30 RPM",
    envVar: "GROQ_API_KEY",
    models: [
      { id: "groq-llama-3.3-70b", name: "Llama 3.3 70B", tier: "S+", bench: "72.0%", context: "128k" },
      { id: "groq-mixtral-8x7b", name: "Mixtral 8x7B", tier: "A", bench: "52.0%", context: "32k" }
    ]
  },
  {
    id: "google",
    name: "Google AI Studio",
    modelsCount: 6,
    tierRange: "B+ → C",
    freeTier: "15-60 RPM",
    envVar: "GOOGLE_API_KEY",
    models: [
      { id: "gemini-3-pro", name: "Gemini 3 Pro", tier: "S+", bench: "76.2%", context: "2M" },
      { id: "gemini-3-flash", name: "Gemini 3 Flash", tier: "S", bench: "71.0%", context: "1M" }
    ]
  },
  {
    id: "cerebras",
    name: "Cerebras",
    modelsCount: 4,
    tierRange: "S+ → B",
    freeTier: "30 RPM",
    envVar: "CEREBRAS_API_KEY",
    models: [
      { id: "cer-llama-3.1-70b", name: "Llama 3.1 70B", tier: "S+", bench: "70.5%", context: "128k" }
    ]
  },
  {
    id: "cloudflare",
    name: "Cloudflare Workers AI",
    modelsCount: 15,
    tierRange: "S → B",
    freeTier: "10K neurons/day",
    envVar: "CLOUDFLARE_API_TOKEN",
    models: [
      { id: "cf-llama-3.3-70b", name: "Llama 3.3 70B", tier: "S", bench: "68.0%", context: "32k" }
    ]
  },
  {
    id: "deepinfra",
    name: "DeepInfra",
    modelsCount: 12,
    tierRange: "S → B",
    freeTier: "Trial Credit",
    envVar: "DEEPINFRA_API_KEY",
    models: [
      { id: "di-llama-3-70b", name: "Llama 3 70B", tier: "S", bench: "69.0%", context: "32k" }
    ]
  },
  {
    id: "replicate",
    name: "Replicate",
    modelsCount: 100,
    tierRange: "S+ → C",
    freeTier: "Limited Trial",
    envVar: "REPLICATE_API_TOKEN",
    models: [
      { id: "rep-flux-pro", name: "Flux Pro", tier: "S+", bench: "Image Specialist", context: "N/A" }
    ]
  },
  {
    id: "together",
    name: "Together AI",
    modelsCount: 50,
    tierRange: "S → B",
    freeTier: "$5 Credit",
    envVar: "TOGETHER_API_KEY",
    models: [
      { id: "tg-llama-3-8b", name: "Llama 3 8B", tier: "A", bench: "55.0%", context: "8k" }
    ]
  }
];
