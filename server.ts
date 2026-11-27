import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

interface SearchRequestBody {
  year?: string;
  make?: string;
  model?: string;
  trim?: string;
  partQuery?: string;
  conditionFilter?: "all" | "oem" | "aftermarket";
}

interface RawOffer {
  storeName?: string;
  brand?: string;
  partNumber?: string;
  partType?: string;
  price?: number | string;
  shippingCost?: number | string;
  shippingText?: string;
  availability?: string;
  warranty?: string;
  purchaseUrl?: string;
  notes?: string;
}

interface RawManufacturerInfo {
  partName?: string;
  partCategory?: string;
  oemManufacturer?: string;
  oemPartNumber?: string;
  alternateOemNumbers?: string[];
  fitmentNotes?: string;
  interchangeNumbers?: Array<{ brand?: string; partNumber?: string }>;
  specs?: Array<{ label?: string; value?: string }>;
}

interface RawParsedSearch {
  summary?: string;
  manufacturerInfo?: RawManufacturerInfo;
  offers?: RawOffer[];
}

interface GroundingChunkWeb {
  uri?: string;
  title?: string;
}

interface GroundingChunk {
  web?: GroundingChunkWeb;
}

const PORT = Number(process.env.PORT) || 3000;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in the server environment.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function parseNumericPrice(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.max(0, Number(value.toFixed(2)));
  }
  if (typeof value === "string") {
    const cleaned = value.replace(/[^0-9.]/g, "");
    const parsed = Number.parseFloat(cleaned);
    if (Number.isFinite(parsed)) {
      return Math.max(0, Number(parsed.toFixed(2)));
    }
  }
  return fallback;
}

function extractJsonPayload(rawText: string): RawParsedSearch {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;

  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error("Model response did not contain a valid JSON payload.");
  }

  const jsonSlice = candidate.slice(firstBrace, lastBrace + 1);
  return JSON.parse(jsonSlice) as RawParsedSearch;
}

function sanitizeHttpUrl(url: string | undefined): string {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed;
  }
  return "";
}

function buildFallbackStoreUrl(storeName: string, searchQuery: string): string {
  const q = encodeURIComponent(searchQuery);
  const lower = storeName.toLowerCase();
  if (lower.includes("autozone")) return `https://www.autozone.com/searchresult?searchText=${q}`;
  if (lower.includes("o'reilly") || lower.includes("oreilly")) {
    return `https://www.oreillyauto.com/search?q=${q}`;
  }
  if (lower.includes("advance")) {
    return `https://shop.advanceautoparts.com/web/SearchResults?searchTerm=${q}`;
  }
  if (lower.includes("rockauto")) {
    return `https://www.rockauto.com/en/partsearch/?partnum=${q}`;
  }
  if (lower.includes("napa")) return `https://www.napaonline.com/en/search?text=${q}`;
  if (lower.includes("amazon")) return `https://www.amazon.com/s?k=${q}`;
  if (lower.includes("carparts")) return `https://www.carparts.com/search?q=${q}`;
  if (lower.includes("summit")) {
    return `https://www.summitracing.com/search?keyword=${q}`;
  }
  return `https://www.google.com/search?q=${q}`;
}

function normalizePartType(value: string | undefined): "OEM" | "Aftermarket" | "Performance" {
  const lower = (value ?? "").toLowerCase();
  if (lower.includes("oem") || lower.includes("genuine") || lower.includes("factory")) {
    return "OEM";
  }
  if (lower.includes("perf") || lower.includes("sport") || lower.includes("racing")) {
    return "Performance";
  }
  return "Aftermarket";
}

function matchSourceUrl(
  storeName: string,
  sources: Array<{ title: string; uri: string }>
): string {
  const tokens = storeName
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .split(/\s+/)
    .filter((t) => t.length >= 3 && t !== "auto" && t !== "parts" && t !== "store");

  for (const source of sources) {
    const hay = `${source.title} ${source.uri}`.toLowerCase();
    if (tokens.some((tok) => hay.includes(tok))) {
      return source.uri;
    }
  }
  return "";
}

async function generatePartsSearchWithRetry(
  ai: GoogleGenAI,
  prompt: string,
  systemInstruction: string
) {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          systemInstruction,
          tools: [{ googleSearch: {} }],
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = msg.includes("429") || msg.includes("503") || msg.includes("500");
      if (!isTransient || attempt === 1) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 900 * (attempt + 1)));
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post("/api/search-parts", async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as SearchRequestBody;
    const year = String(body.year ?? "").trim();
    const make = String(body.make ?? "").trim();
    const model = String(body.model ?? "").trim();
    const trim = String(body.trim ?? "").trim();
    const partQuery = String(body.partQuery ?? "").trim();
    const conditionFilter =
      body.conditionFilter === "oem" || body.conditionFilter === "aftermarket"
        ? body.conditionFilter
        : "all";

    if (!year || !make || !model || !partQuery) {
      res.status(400).json({
        error: "Please enter year, make, model, and the part you are looking for.",
      });
      return;
    }

    const vehicleLabel = [year, make, model, trim].filter(Boolean).join(" ");

    try {
      const ai = getAiClient();

      const systemInstruction = `You are an expert automotive parts sourcing AI agent.
Your job is to search the live web using Google Search to find real prices, stock availability, direct store links, and accurate manufacturer OEM part numbers for a customer's exact vehicle.

Search across major online and national auto parts stores such as RockAuto, AutoZone, O'Reilly Auto Parts, Advance Auto Parts, NAPA Auto Parts, Amazon Automotive, CarParts.com, PartsGeek, Summit Racing, and official OEM dealership parts stores (e.g. HondaPartsNow, ToyotaPartsDeal, FordParts, GMPartsDirect).

Filter preference requested: ${conditionFilter}.
- If "oem", focus primarily on Genuine OEM / factory manufacturer parts alongside exact OEM-supplier equivalents (e.g., Denso, Akebono, Bosch, Motorcraft, ACDelco).
- If "aftermarket", focus primarily on value aftermarket brands.
- If "all", include both the lowest-priced aftermarket options and at least 1 genuine OEM option when available.

Return ONLY a single valid JSON object (no surrounding markdown prose) with this exact structure:
{
  "summary": "1-2 sentence plain-English takeaway naming the cheapest verified option, its price, and the OEM part number.",
  "manufacturerInfo": {
    "partName": "Normalized part title",
    "partCategory": "System category (e.g., Braking System · Front Axle)",
    "oemManufacturer": "Original vehicle/tier-1 maker (e.g., Honda Genuine / Nissin)",
    "oemPartNumber": "Primary exact OEM part number",
    "alternateOemNumbers": ["Any superseded or alternate OEM part numbers"],
    "fitmentNotes": "Exact trim, engine, position, or hardware compatibility notes",
    "interchangeNumbers": [
      { "brand": "Brand Name", "partNumber": "Cross-reference SKU" }
    ],
    "specs": [
      { "label": "Spec name", "value": "Spec value" }
    ]
  },
  "offers": [
    {
      "storeName": "Retailer name (e.g. RockAuto, AutoZone, Amazon, O'Reilly Auto Parts, Advance Auto Parts, NAPA Auto Parts, CarParts.com)",
      "brand": "Part brand (e.g. Wagner, Duralast, Akebono, Genuine OEM)",
      "partNumber": "Exact SKU or manufacturer part number at that store",
      "partType": "OEM" | "Aftermarket" | "Performance",
      "price": 34.99,
      "shippingCost": 0,
      "shippingText": "Free store pickup" | "Free shipping" | "$7.99 shipping",
      "availability": "In Stock · Pickup today" | "Ships in 1-2 business days",
      "warranty": "Limited Lifetime" | "2-Year / 24,000 mi",
      "purchaseUrl": "https://... direct product or search URL from your web search results",
      "notes": "Brief 1-line fitment or kit detail"
    }
  ]
}

Provide 5 to 8 realistic, verified store offers sorted by lowest total price when possible. Always include real prices found in web search results (never $0.00 unless free). Every purchaseUrl should be a valid https:// URL from your search results or the store's direct listing page.`;

      const prompt = `Search online auto parts stores right now for:
Vehicle: ${vehicleLabel}
Part needed: ${partQuery}

Find:
1. The exact manufacturer OEM part number, superseded OEM numbers, and aftermarket interchange part numbers for the ${vehicleLabel}.
2. Current pricing across online and mobile auto parts stores (RockAuto, AutoZone, O'Reilly Auto Parts, Advance Auto Parts, NAPA Auto Parts, Amazon, CarParts.com, and OEM parts dealers).
3. Direct purchase URLs and shipping/pickup costs so we can identify the cheapest total landed price.`;

      const response = await generatePartsSearchWithRetry(ai, prompt, systemInstruction);
      const rawText = response.text ?? "";

      const groundingChunks = (response.candidates?.[0]?.groundingMetadata?.groundingChunks ??
        []) as GroundingChunk[];

      const sources: Array<{ title: string; uri: string }> = [];
      const seenUris = new Set<string>();
      for (const chunk of groundingChunks) {
        const uri = sanitizeHttpUrl(chunk.web?.uri);
        if (uri && !seenUris.has(uri)) {
          seenUris.add(uri);
          sources.push({
            title: chunk.web?.title?.trim() || new URL(uri).hostname,
            uri,
          });
        }
      }

      const parsed = extractJsonPayload(rawText);
      const mfg = parsed.manufacturerInfo ?? {};
      const oemPartNumber = String(mfg.oemPartNumber ?? "Check VIN fitment").trim();

      const rawOffers = Array.isArray(parsed.offers) ? parsed.offers : [];
      const normalizedOffers = rawOffers
        .map((offer, index) => {
          const storeName = String(offer.storeName ?? "Auto Parts Store").trim();
          const brand = String(offer.brand ?? "OEM / Standard").trim();
          const partNumber = String(offer.partNumber ?? oemPartNumber).trim();
          const price = parseNumericPrice(offer.price, 0);
          const shippingCost = parseNumericPrice(offer.shippingCost, 0);
          const totalPrice = Number((price + shippingCost).toFixed(2));

          let purchaseUrl = sanitizeHttpUrl(offer.purchaseUrl);
          if (!purchaseUrl) {
            purchaseUrl = matchSourceUrl(storeName, sources);
          }
          if (!purchaseUrl) {
            purchaseUrl = buildFallbackStoreUrl(
              storeName,
              `${partNumber !== "Check VIN fitment" ? partNumber : `${vehicleLabel} ${partQuery}`}`
            );
          }

          return {
            id: `${storeName.toLowerCase().replace(/[^a-z0-9]/g, "-")}-${index}`,
            storeName,
            brand,
            partNumber,
            partType: normalizePartType(offer.partType),
            price,
            shippingCost,
            totalPrice,
            shippingText:
              String(offer.shippingText ?? "").trim() ||
              (shippingCost === 0 ? "Free shipping / pickup" : `$${shippingCost.toFixed(2)} shipping`),
            availability: String(offer.availability ?? "Check store stock").trim(),
            warranty: String(offer.warranty ?? "Manufacturer standard").trim(),
            purchaseUrl,
            notes: String(offer.notes ?? "").trim(),
          };
        })
        .filter((offer) => offer.price > 0)
        .sort((a, b) => a.totalPrice - b.totalPrice)
        .map((offer, idx) => ({
          ...offer,
          isLowestPrice: idx === 0,
        }));

      if (normalizedOffers.length === 0) {
        res.status(502).json({
          error:
            "Could not retrieve priced store listings for that part. Try adding a trim or simplifying the part name.",
        });
        return;
      }

      res.json({
        vehicleLabel,
        partQuery,
        searchedAt: new Date().toISOString(),
        summary:
          String(parsed.summary ?? "").trim() ||
          `Lowest price found for ${vehicleLabel} ${partQuery} is $${normalizedOffers[0].totalPrice.toFixed(2)} at ${normalizedOffers[0].storeName}.`,
        manufacturerInfo: {
          partName: String(mfg.partName ?? partQuery).trim(),
          partCategory: String(mfg.partCategory ?? "Replacement Component").trim(),
          oemManufacturer: String(mfg.oemManufacturer ?? `${make} Genuine`).trim(),
          oemPartNumber,
          alternateOemNumbers: Array.isArray(mfg.alternateOemNumbers)
            ? mfg.alternateOemNumbers.map((s) => String(s).trim()).filter(Boolean)
            : [],
          fitmentNotes:
            String(mfg.fitmentNotes ?? "").trim() ||
            `Verify engine displacement and trim on ${vehicleLabel} before ordering.`,
          interchangeNumbers: Array.isArray(mfg.interchangeNumbers)
            ? mfg.interchangeNumbers
                .map((item) => ({
                  brand: String(item.brand ?? "").trim(),
                  partNumber: String(item.partNumber ?? "").trim(),
                }))
                .filter((item) => item.brand && item.partNumber)
            : [],
          specs: Array.isArray(mfg.specs)
            ? mfg.specs
                .map((item) => ({
                  label: String(item.label ?? "").trim(),
                  value: String(item.value ?? "").trim(),
                }))
                .filter((item) => item.label && item.value)
            : [],
        },
        offers: normalizedOffers,
        sources: sources.slice(0, 8),
      });
    } catch (error) {
      console.error("Search parts error:", error);
      const message = error instanceof Error ? error.message : "Failed to search auto parts stores.";

      if (message.includes("API_KEY_INVALID") || message.includes("PERMISSION_DENIED")) {
        res.status(401).json({
          error: "Gemini API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.",
        });
        return;
      }
      if (message.includes("RESOURCE_EXHAUSTED")) {
        res.status(429).json({
          error: "Search quota temporarily reached. Please wait a moment and try again.",
        });
        return;
      }

      res.status(500).json({
        error: message,
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`PartScout server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Fatal server startup error:", err);
  process.exit(1);
});
