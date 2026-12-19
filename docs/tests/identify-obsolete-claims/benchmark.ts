import z from "zod";

const basicResultSchema = z.object({
  model_id: z.string(),
  name: z.string(),
  verdict: z.enum([
    "pass-correct",
    "pass-partial",
    "fail-incorrect",
    "fail-execution",
    "fail-crashed",
  ]),
});

const resultSchema = z
  .object({
    inference_engine: z.enum(["llama.cpp", "Ollama"]),
    category: z.enum([
      "1B dense",
      "4B dense",
      "8B dense",
      "30B dense",
      "8B sparse",
      "30B sparse",
    ]),
    tool_calls: z
      .preprocess(
        (val) => (typeof val === "string" ? val.split("\n") : val),
        z.array(z.string()),
      )
      .optional(),
    total_tokens: z.number().optional(),
    reasoning: z.boolean().or(z.string()).optional(),
    supports_preserve_reasoning: z.boolean().optional(),
    sampling_parameters: z.string().optional(),
    observations: z.string().optional(),
  })
  .extend(basicResultSchema.shape);

const cloudResultSchema = z.array(
  z
    .object({
      provider: z.enum(["Openrouter", "Ollama cloud", "Hugging Face"]),
      observations: z.string().optional(),
      usage: z
        .object({
          total_cost: z.number(),
          total_output_tokens: z.number(),
          request_count: z.number(),
        })
        .optional(),
    })
    .extend(basicResultSchema.shape),
);

const resultFiles = [
  "Aleph-Alpha-Bienenelfe-Mini-GGUF-Q6_K.json",
  "AtomicChat-Flint-GGUF-IQ2_XXS.json",
  "AtomicChat-Ornith-1.5-35B-A3B-GGUF-IQ3_XXS.json",
  "AtomicChat-Qwen3.5-4B-GGUF-Q8_0.json",
  "AtomicChat-gemma-4-26B-A4B-it-GGUF-IQ4_XS.json",
  "IFM-K2-Horizon-0.9B-GGUF-Q8_0.json",
  "IFM-K2-Horizon-3.7B-GGUF-Q4_K_M.json",
  "IFM-K2-Horizon-3.7B-GGUF-Q8_0.json",
  "IFM-K2-Horizon-7B-GGUF-Q4_K_M.json",
  "InternScience-Agents-A1-4B-Q8_0-GGUF-Q8_0.json",
  "JetBrains-Mellum2.1-12B-A2.5B-Thinking-GGUF-Q4_K_M.json",
  "LiquidAI-LFM2.5-2.6B-GGUF-Q8_0.json",
  "LiquidAI-LFM2.5-24B-A2B-GGUF-Q4_0.json",
  "LiquidAI-LFM3-1.7B-GGUF-Q8_0.json",
  "Nanbeige-Nanbeige4.3-3B-GGUF-Q8_0.json",
  "ServiceNow-AI-Apriel-1.6-15b-Thinker-Q4_K_M.json",
  "bartowski-GrootTeam_Groot-19B-A3B-261023-GGUF-Q4_K_M.json",
  "bartowski-K2-Horizon-MoVA-36B-A4B-GGUF-IQ2_S.json",
  "bartowski-Laguna-XS-2.1-GGUF-IQ3_XXS.json",
  "bartowski-MiMo-V2.6-Distill-Qwen-9B-GGUF-Q4_K_M.json",
  "bartowski-Muse-Glimmer-1.5-30B-GGUF-IQ3_XXS.json",
  "bartowski-Nanbeige_Nanbeige4.3-33B-GGUF-IQ2_XXS.json",
  "bartowski-ai9stars_G9v3-3B-GGUF-Q8_0.json",
  "bartowski-zai-org_GLM-4.7-Flash-GGUF-IQ3_M.json",
  "batiai-Qwen3.8-27B-GGUF-Q2_K_S.json",
  "bonsai-2-4b.json",
  "ggml-org-GLM-4.6V-Flash-GGUF-Q4_K_M.json",
  "ggml-org-Inkling-2-Mini-GGUF-IQ4_NL.json",
  "ggml-org-SmolLM3-3B-GGUF-Q8_0.json",
  "ggml-org-gemma-4-12B-it-GGUF-Q4_0.json",
  "ggml-org-gemma-4-E4B-it-GGUF-Q8_0.json",
  "ggml-org-Qwen4-35B-A3B-GGUF-Q2_K.json",
  "granite4.2-3b.json",
  "inclusionAI-Ling-3.0-tiny-GGUF-Q8_0.json",
  "janhq-Jan-code-4b-gguf-Q8_0.json",
  "nemotron-3-nano-4b.json",
  "north-mini-code-1.0-q4_K_M.json",
  "openbmb-MiniCPM5-15B-A2.5B-GGUF-Q4_K_M.json",
  "ornith-ai-Ornith-1.5-9B-GGUF-Q4_K_M.json",
  "poolside-Laguna-XS-2.1-GGUF-Q4_K_M.json",
  "prism-ml-Ternary-Bonsai-2-27B-gguf-Q2_0.json",
  "unsloth-Inkling-2-Mini-GGUF-IQ3_XXS.json",
];

const resultPath =
  import.meta.url.split("/").slice(0, -1).join("/") + "/results/";

const fetchResults = async () => {
  const results = await Promise.all(
    resultFiles.map((file) => fetch(resultPath + file).then((a) => a.json())),
  );
  return results.map((res) => resultSchema.parse(res));
};

const fetchCloudResults = async () => {
  const results = await fetch(resultPath + "cloud.json").then((a) => a.json());
  return cloudResultSchema.parse(results);
};

const fetcher = <T extends any>(fn: () => Promise<T>) => {
  let promise: Promise<T>;
  return () => {
    if (promise) return promise;
    return (promise = fn());
  };
};

export const getData = fetcher(() =>
  Promise.all([
    fetch(
      import.meta.url.split("/").slice(0, -1).join("/") + "/details.md",
    ).then((res) => res.text()),
    fetchResults(),
    fetch(
      import.meta.url.split("/").slice(0, -1).join("/") + "/cloud-details.md",
    ).then((res) => res.text()),
    fetchCloudResults(),
  ]),
);
