"use client";

import {
  Camera,
  Check,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  Home,
  LogOut,
  MessageCircle,
  Minus,
  PackageOpen,
  Plus,
  RefreshCw,
  ScanLine,
  Search,
  Send,
  Settings,
  X,
} from "lucide-react";
import FloatingActionMenu from "@/components/ui/floating-action-menu";
import { applyTheme, getEffectiveTheme, syncThemeColor } from "@/lib/theme";
import type { Session, User } from "@supabase/supabase-js";
import {
  ChangeEvent,
  FormEvent,
  ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type BarcodeNutrition = {
  basis?: string;
  calories?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  sugar?: number;
  fiber?: number;
  sodiumMg?: number;
  nutriScore?: string;
  servingSize?: string;
};

type PantryItem = {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  expiresIn: number;
  location: string;
  color: string;
  barcode?: string;
  brand?: string;
  matchedBarcode?: string;
  nutrition?: BarcodeNutrition;
  productImageUrl?: string;
  lookupSource?: "barcode" | "camera" | "openfoodfacts";
  lookupStatus?: "found" | "not_found";
  lookupMessage?: string;
};

type PantryItemRow = {
  id: string;
  user_id: string;
  name: string;
  category: string;
  quantity: number | string;
  unit: string;
  expires_in: number | string;
  location: string;
  color: string;
};

type Recipe = {
  id: string;
  name: string;
  time: string;
  style: string;
  energy: string;
  ingredients: string[];
  optionalMissing: string[];
  highlight: string;
};

type RecipeMatch = Recipe & {
  available: string[];
  missing: string[];
  match: number;
};

type AiRecommendation = RecipeMatch;

type CookingRecipe = RecipeMatch & {
  prepNotes: string[];
  instructions: string[];
};

type PantryAction = {
  type: "add" | "remove" | "update" | "clear";
  name: string;
  quantity?: number;
  unit?: string;
  category?: string;
  expiresIn?: number;
  location?: string;
  reason?: string;
};

type ShoppingSuggestion = {
  name: string;
  reason: string;
  goal: string;
  priority: string;
};

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  ready?: AiRecommendation[];
  stretch?: AiRecommendation[];
  pantryActions?: PantryAction[];
  shoppingList?: ShoppingSuggestion[];
  nutritionNotes?: string[];
  loading?: boolean;
  source?: "gemini" | "local";
};

type BarcodeDetectorResult = {
  rawValue: string;
  format?: string;
};

type BarcodeDetectorShape = {
  detect: (source: CanvasImageSource) => Promise<BarcodeDetectorResult[]>;
};

type BarcodeDetectorConstructor = new () => BarcodeDetectorShape;

declare global {
  interface Window {
    BarcodeDetector?: BarcodeDetectorConstructor;
  }
}

type DetectedBarcodeItem = {
  barcode: string;
  productName?: string;
  category?: string;
  quantity?: number;
  unit?: string;
  expiresIn?: number;
  brand?: string;
  matchedBarcode?: string;
  nutrition?: BarcodeNutrition;
  productImageUrl?: string;
  lookupSource?: "barcode" | "camera" | "openfoodfacts";
  lookupStatus?: "found" | "not_found";
  lookupMessage?: string;
};

type DetectedReceiptItem = {
  name: string;
  category?: string;
  quantity?: number;
  unit?: string;
  expiresIn?: number;
};

type ReceiptScanResponse = {
  storeName?: string;
  items?: DetectedReceiptItem[];
  error?: string;
};

type AuthMode = "sign-in" | "sign-up";

type SyncStatus = "idle" | "loading" | "saving" | "saved" | "error";

type SupabasePantryError = {
  code?: string;
  details?: string;
  hint?: string;
  message?: string;
};

type AuthApiResponse = {
  session?: Session | null;
  user?: User | null;
  error?: string;
  code?: string;
};

type PantryApiResponse = {
  items?: PantryItemRow[];
  error?: string;
  code?: string;
  details?: string;
  hint?: string;
  message?: string;
};

type TabId = "home" | "pantry" | "scan" | "chat" | "recipes";

const authSessionStorageKey = "cauldron-auth-session";

const pantrySeed: PantryItem[] = [
  {
    id: "eggs",
    name: "Eggs",
    category: "Protein",
    quantity: 8,
    unit: "count",
    expiresIn: 2,
    location: "Fridge",
    color: "bg-cat-bakery text-ink",
  },
  {
    id: "spinach",
    name: "Spinach",
    category: "Produce",
    quantity: 1,
    unit: "bunch",
    expiresIn: 1,
    location: "Crisper",
    color: "bg-cat-produce text-ink",
  },
  {
    id: "greek-yogurt",
    name: "Greek yogurt",
    category: "Dairy",
    quantity: 0.5,
    unit: "tub",
    expiresIn: 3,
    location: "Fridge",
    color: "bg-cat-dairy text-ink",
  },
  {
    id: "cherry-tomatoes",
    name: "Cherry tomatoes",
    category: "Produce",
    quantity: 14,
    unit: "count",
    expiresIn: 4,
    location: "Counter",
    color: "bg-cat-protein text-ink",
  },
  {
    id: "milk",
    name: "Milk",
    category: "Dairy",
    quantity: 1,
    unit: "L",
    expiresIn: 2,
    location: "Fridge",
    color: "bg-cat-dairy text-ink",
  },
  {
    id: "chicken-thighs",
    name: "Chicken thighs",
    category: "Protein",
    quantity: 600,
    unit: "g",
    expiresIn: 5,
    location: "Freezer",
    color: "bg-cat-protein text-ink",
  },
  {
    id: "rice",
    name: "Rice",
    category: "Grains",
    quantity: 2,
    unit: "kg",
    expiresIn: 80,
    location: "Pantry",
    color: "bg-cat-other text-ink",
  },
  {
    id: "garlic",
    name: "Garlic",
    category: "Produce",
    quantity: 5,
    unit: "cloves",
    expiresIn: 22,
    location: "Pantry",
    color: "bg-cat-other text-ink",
  },
  {
    id: "pasta",
    name: "Pasta",
    category: "Grains",
    quantity: 500,
    unit: "g",
    expiresIn: 120,
    location: "Pantry",
    color: "bg-cat-grain text-ink",
  },
  {
    id: "chickpeas",
    name: "Chickpeas",
    category: "Canned",
    quantity: 2,
    unit: "cans",
    expiresIn: 365,
    location: "Pantry",
    color: "bg-cat-other text-ink",
  },
];

function createBarcodeItem(detectedItem: DetectedBarcodeItem): PantryItem {
  const barcode = detectedItem.barcode.trim();
  const compactCode = barcode.length > 4 ? barcode.slice(-4) : barcode;
  const name = detectedItem.productName?.trim() || `Scanned item ${compactCode}`;
  const category = detectedItem.category?.trim() || "Barcode";

  return {
    id: idFromName(`barcode-${barcode}`),
    name,
    category,
    quantity: detectedItem.quantity && detectedItem.quantity > 0 ? detectedItem.quantity : 1,
    unit: detectedItem.unit?.trim() || "item",
    expiresIn: detectedItem.expiresIn && detectedItem.expiresIn > 0 ? detectedItem.expiresIn : 14,
    location: "Pantry",
    color: colorForCategory(category),
    barcode,
    brand: detectedItem.brand,
    matchedBarcode: detectedItem.matchedBarcode,
    nutrition: detectedItem.nutrition,
    productImageUrl: detectedItem.productImageUrl,
    lookupSource: detectedItem.lookupSource,
    lookupStatus: detectedItem.lookupStatus,
    lookupMessage: detectedItem.lookupMessage,
  };
}

function createReceiptItem(detectedItem: DetectedReceiptItem, index: number): PantryItem {
  const name = detectedItem.name.trim();
  const category = detectedItem.category?.trim() || "Other";

  return {
    id: idFromName(`receipt-${name}-${index}`),
    name,
    category,
    quantity: detectedItem.quantity && detectedItem.quantity > 0 ? detectedItem.quantity : 1,
    unit: detectedItem.unit?.trim() || "item",
    expiresIn: detectedItem.expiresIn && detectedItem.expiresIn > 0 ? detectedItem.expiresIn : 14,
    location: "Pantry",
    color: colorForCategory(category),
  };
}

function formatNutritionNumber(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1).replace(/\.0$/, "");
}

function formatNutritionGrams(value?: number) {
  return value === undefined ? undefined : `${formatNutritionNumber(value)}g`;
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.addEventListener("load", () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
        return;
      }

      reject(new Error("Could not read receipt image."));
    });
    reader.addEventListener("error", () => reject(new Error("Could not read receipt image.")));
    reader.readAsDataURL(file);
  });
}

function pantryRowToItem(row: PantryItemRow): PantryItem {
  const category = row.category || "Other";

  return {
    id: row.id,
    name: row.name,
    category,
    quantity: Number(row.quantity) || 1,
    unit: row.unit || "item",
    expiresIn: Number(row.expires_in) || 0,
    location: row.location || "Pantry",
    color: colorForCategory(category),
  };
}

function serializePantry(items: PantryItem[]) {
  return JSON.stringify(
    [...items]
      .map((item) => ({
        ...item,
        quantity: Number(item.quantity.toFixed(2)),
      }))
      .sort((a, b) => a.id.localeCompare(b.id)),
  );
}

function localPantryKey(userId: string) {
  return `cauldron-pantry:${userId}`;
}

function normalizeStoredPantryItem(item: Partial<PantryItem>): PantryItem | null {
  if (!item.id || !item.name) {
    return null;
  }

  const category = item.category || "Other";

  return {
    id: item.id,
    name: item.name,
    category,
    quantity: Number(item.quantity) > 0 ? Number(item.quantity) : 1,
    unit: item.unit || "item",
    expiresIn: Number(item.expiresIn) >= 0 ? Number(item.expiresIn) : 14,
    location: item.location || "Pantry",
    color: colorForCategory(category),
    barcode: item.barcode,
    brand: item.brand,
    matchedBarcode: item.matchedBarcode,
    nutrition: item.nutrition,
    productImageUrl: item.productImageUrl,
    lookupSource: item.lookupSource,
    lookupStatus: item.lookupStatus,
    lookupMessage: item.lookupMessage,
  };
}

function loadLocalPantry(userId: string) {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const storedPantry = window.localStorage.getItem(localPantryKey(userId));
    const parsed = storedPantry ? JSON.parse(storedPantry) : [];

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .map((item) => normalizeStoredPantryItem(item as Partial<PantryItem>))
      .filter((item): item is PantryItem => item !== null);
  } catch {
    return [];
  }
}

function saveLocalPantry(userId: string, items: PantryItem[]) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(localPantryKey(userId), serializePantry(items));
}

function readStoredAuthSession() {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const storedSession = window.localStorage.getItem(authSessionStorageKey);
    const session = storedSession ? (JSON.parse(storedSession) as Partial<Session>) : null;

    if (!session?.access_token || !session.refresh_token || !session.user?.id) {
      return null;
    }

    return session as Session;
  } catch {
    return null;
  }
}

function saveAuthSession(session: Session | null) {
  if (typeof window === "undefined") {
    return;
  }

  if (!session) {
    window.localStorage.removeItem(authSessionStorageKey);
    return;
  }

  window.localStorage.setItem(authSessionStorageKey, JSON.stringify(session));
}

function shouldRefreshSession(session: Session) {
  if (!session.expires_at) {
    return false;
  }

  return Date.now() / 1000 > session.expires_at - 60;
}

function authHeaders(session: Session | null): Record<string, string> {
  return session?.access_token
    ? {
        Authorization: `Bearer ${session.access_token}`,
      }
    : {};
}

function apiErrorFromPayload(payload: unknown, fallbackMessage: string) {
  const data =
    payload && typeof payload === "object" ? (payload as Record<string, unknown>) : {};
  const message =
    typeof data.error === "string"
      ? data.error
      : typeof data.message === "string"
        ? data.message
        : fallbackMessage;
  const error = new Error(message) as Error & SupabasePantryError;

  if (typeof data.code === "string") {
    error.code = data.code;
  }

  if (typeof data.details === "string") {
    error.details = data.details;
  }

  if (typeof data.hint === "string") {
    error.hint = data.hint;
  }

  return error;
}

async function apiRequest<T>(
  path: string,
  init: RequestInit,
  fallbackMessage: string,
): Promise<T> {
  try {
    const response = await fetch(path, init);
    const payload = await response.json().catch(() => null);

    if (!response.ok) {
      throw apiErrorFromPayload(payload, fallbackMessage);
    }

    return payload as T;
  } catch (error) {
    if (error instanceof TypeError && error.message.toLowerCase().includes("failed to fetch")) {
      throw new Error(
        `${fallbackMessage} The Cauldron app server is not reachable. Restart the Next dev server and try again.`,
      );
    }

    throw error;
  }
}

function pantrySyncErrorMessage(error: SupabasePantryError) {
  const message = error.message || "Could not sync pantry";
  const code = error.code || "";
  const lowerMessage = message.toLowerCase();

  if (code === "42P01" || code === "PGRST205" || lowerMessage.includes("does not exist")) {
    return "Cloud pantry table is missing. Run the pantry_items setup SQL. Saved locally on this device.";
  }

  if (code === "42703" || lowerMessage.includes("column")) {
    return `Cloud pantry table has different columns. Run the reset pantry_items SQL. Saved locally. ${message}`;
  }

  if (code === "42501" || lowerMessage.includes("row-level security") || lowerMessage.includes("permission")) {
    return `Cloud pantry privacy rules need setup. Run the pantry_items setup SQL. Saved locally. ${message}`;
  }

  return `Cloud pantry setup needs attention. Saved locally. ${message}`;
}

async function replaceSupabasePantry(session: Session, items: PantryItem[]) {
  await apiRequest<PantryApiResponse>(
    "/api/pantry",
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders(session),
      },
      body: JSON.stringify({ items }),
    },
    "Could not save pantry.",
  );
}

const recipes: Recipe[] = [
  {
    id: "frittata",
    name: "Spinach Tomato Frittata",
    time: "18 min",
    style: "Breakfast",
    energy: "Use tonight",
    ingredients: ["eggs", "spinach", "cherry tomatoes", "milk"],
    optionalMissing: ["feta"],
    highlight: "Clears 3 expiring ingredients",
  },
  {
    id: "rice-bowl",
    name: "Garlic Chicken Rice Bowls",
    time: "28 min",
    style: "Dinner",
    energy: "High protein",
    ingredients: ["chicken thighs", "rice", "garlic"],
    optionalMissing: ["lime", "cucumber"],
    highlight: "Freezer-friendly batch meal",
  },
  {
    id: "yogurt-pasta",
    name: "Creamy Yogurt Pasta",
    time: "16 min",
    style: "Quick lunch",
    energy: "Low waste",
    ingredients: ["greek yogurt", "pasta", "garlic", "cherry tomatoes"],
    optionalMissing: ["parmesan"],
    highlight: "Uses yogurt before it turns",
  },
  {
    id: "curry",
    name: "Chickpea Pantry Curry",
    time: "24 min",
    style: "One pot",
    energy: "Shelf-stable",
    ingredients: ["chickpeas", "rice", "garlic"],
    optionalMissing: ["coconut milk", "curry paste"],
    highlight: "Built from pantry staples",
  },
];

const aiRecipeCatalog: Recipe[] = [
  ...recipes,
  {
    id: "tomato-chickpea-pasta",
    name: "Tomato Chickpea Pasta",
    time: "19 min",
    style: "Lunch",
    energy: "Pantry boost",
    ingredients: ["chickpeas", "pasta", "cherry tomatoes", "garlic"],
    optionalMissing: [],
    highlight: "A fast meal from canned and dry goods",
  },
  {
    id: "yogurt-egg-bowl",
    name: "Jammy Eggs with Yogurt Rice",
    time: "14 min",
    style: "Brunch",
    energy: "Use soon",
    ingredients: ["eggs", "greek yogurt", "rice", "garlic"],
    optionalMissing: [],
    highlight: "Uses eggs and yogurt before they expire",
  },
  {
    id: "chicken-yogurt-flatbreads",
    name: "Garlic Chicken Yogurt Flatbreads",
    time: "30 min",
    style: "Dinner",
    energy: "2-item shop",
    ingredients: ["chicken thighs", "greek yogurt", "garlic", "flatbread", "cucumber"],
    optionalMissing: [],
    highlight: "Turns pantry protein into a fresh wrap night",
  },
  {
    id: "tomato-shakshuka",
    name: "Cherry Tomato Shakshuka",
    time: "24 min",
    style: "One pan",
    energy: "1-item shop",
    ingredients: ["eggs", "cherry tomatoes", "garlic", "paprika"],
    optionalMissing: [],
    highlight: "A saucy egg dinner with one spice upgrade",
  },
  {
    id: "coconut-chickpea-curry",
    name: "Coconut Chickpea Curry",
    time: "26 min",
    style: "Dinner",
    energy: "2-item shop",
    ingredients: ["chickpeas", "rice", "garlic", "coconut milk", "curry paste"],
    optionalMissing: [],
    highlight: "A richer version of the pantry curry",
  },
  {
    id: "spinach-feta-pasta",
    name: "Spinach Feta Pasta",
    time: "17 min",
    style: "Quick lunch",
    energy: "1-item shop",
    ingredients: ["spinach", "pasta", "garlic", "feta"],
    optionalMissing: [],
    highlight: "Uses spinach fast with one salty add-on",
  },
];

const tabItems = [
  { id: "home" as const, label: "Home", icon: Home },
  { id: "pantry" as const, label: "Pantry", icon: PackageOpen },
  { id: "scan" as const, label: "Scan", icon: ScanLine },
  { id: "chat" as const, label: "Ask", icon: MessageCircle },
  { id: "recipes" as const, label: "Cook", icon: ChefHat },
];

const normalized = (value: string) => value.toLowerCase().trim();

const idFromName = (value: string) =>
  normalized(value)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const formatIngredient = (value: string) =>
  value
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

function isClearPantryPrompt(prompt: string) {
  const lowerPrompt = normalized(prompt);
  const hasClearVerb = /\b(clear|empty|remove|delete)\b/.test(lowerPrompt);
  const hasEverything = /\b(all|everything|entire|every)\b/.test(lowerPrompt);
  const hasPantryTarget = /\b(pantry|items|ingredients|food)\b/.test(lowerPrompt);

  return (
    (hasClearVerb && hasEverything && hasPantryTarget) ||
    /\b(clear|empty)\s+(the\s+)?pantry\b/.test(lowerPrompt)
  );
}

function colorForCategory(category: string) {
  const key = normalized(category);

  if (key.includes("protein")) return "bg-cat-protein text-ink";
  if (key.includes("produce")) return "bg-cat-produce text-ink";
  if (key.includes("dairy")) return "bg-cat-dairy text-ink";
  if (key.includes("grain")) return "bg-cat-grain text-ink";
  if (key.includes("canned")) return "bg-cat-other text-ink";
  if (key.includes("bakery")) return "bg-cat-bakery text-ink";

  return "bg-cat-other text-ink";
}

function buildAiRecommendations(prompt: string, pantryNames: Set<string>) {
  const normalizedPrompt = normalized(prompt);
  const allIngredients = Array.from(
    new Set(aiRecipeCatalog.flatMap((recipe) => recipe.ingredients)),
  );
  const requestedIngredients = allIngredients.filter((ingredient) =>
    normalizedPrompt.includes(ingredient),
  );

  const scored = aiRecipeCatalog
    .map((recipe) => {
      const available = recipe.ingredients.filter((ingredient) =>
        pantryNames.has(ingredient),
      );
      const missing = recipe.ingredients.filter(
        (ingredient) => !pantryNames.has(ingredient),
      );
      const requestedMatch = requestedIngredients.filter((ingredient) =>
        recipe.ingredients.includes(ingredient),
      ).length;
      const expiryBoost = recipe.ingredients.some((ingredient) =>
        ["eggs", "spinach", "milk", "greek yogurt", "cherry tomatoes"].includes(
          ingredient,
        ),
      )
        ? 2
        : 0;
      const match = Math.round((available.length / recipe.ingredients.length) * 100);

      return {
        ...recipe,
        available,
        missing,
        match,
        score: requestedMatch * 20 + available.length * 3 - missing.length * 8 + expiryBoost,
      };
    })
    .sort((a, b) => b.score - a.score || b.match - a.match);
  const toRecommendation = (recipe: (typeof scored)[number]): AiRecommendation => ({
    id: recipe.id,
    name: recipe.name,
    time: recipe.time,
    style: recipe.style,
    energy: recipe.energy,
    ingredients: recipe.ingredients,
    optionalMissing: recipe.optionalMissing,
    highlight: recipe.highlight,
    available: recipe.available,
    missing: recipe.missing,
    match: recipe.match,
  });

  const ready = scored
    .filter((recipe) => recipe.missing.length === 0)
    .slice(0, 3)
    .map(toRecommendation);
  const stretch = scored
    .filter((recipe) => recipe.missing.length >= 1 && recipe.missing.length <= 2)
    .slice(0, 2)
    .map(toRecommendation);

  return {
    ready,
    stretch,
    requestedIngredients,
  };
}

function createAssistantMessage(
  prompt: string,
  pantryNames: Set<string>,
  id = `assistant-${Date.now()}`,
): ChatMessage {
  if (pantryNames.size === 0) {
    return {
      id,
      role: "assistant",
      text: "Your pantry is empty. Scan a receipt or tell me what you bought, and I can suggest what to cook.",
      ready: [],
      stretch: [],
      source: "local",
    };
  }

  const recommendations = buildAiRecommendations(prompt, pantryNames);
  const requestedText =
    recommendations.requestedIngredients.length > 0
      ? ` using ${recommendations.requestedIngredients
          .map(formatIngredient)
          .join(", ")}`
      : "";

  return {
    id,
    role: "assistant",
    text: recipeSummaryText(
      recommendations.ready.length,
      recommendations.stretch.length,
      requestedText,
    ),
    ready: recommendations.ready,
    stretch: recommendations.stretch,
    source: "local",
  };
}

function recipeSummaryText(readyCount: number, stretchCount: number, requestedText = "") {
  if (readyCount === 0 && stretchCount === 0) {
    return "Nothing in the recipe list fits your pantry yet. Add a few more ingredients and ask again.";
  }

  const parts = [
    readyCount > 0 ? `${readyCount} you can make now${requestedText}` : "",
    stretchCount > 0
      ? `${stretchCount} that ${stretchCount === 1 ? "needs" : "need"} one or two more things`
      : "",
  ].filter(Boolean);

  return `${parts.join(", and ")}.`.replace(/^./, (letter) => letter.toUpperCase());
}

function listJoin(values: string[]) {
  if (values.length <= 1) {
    return values.join("");
  }

  return `${values.slice(0, -1).join(", ")} and ${values[values.length - 1]}`;
}

function buildCookingRecipe(recipe: RecipeMatch): CookingRecipe {
  const setOut =
    recipe.ingredients.length > 4
      ? `${recipe.ingredients.slice(0, 4).join(", ")} and the rest`
      : listJoin(recipe.ingredients);
  const prepNotes = [
    `Set out the ${setOut}.`,
    recipe.missing.length > 0
      ? `Pick up ${listJoin(recipe.missing)} first.`
      : "You have everything you need.",
    `It takes about ${recipe.time.toLowerCase()}.`,
  ];
  const recipeInstructions: Record<string, string[]> = {
    frittata: [
      "Whisk the eggs with a splash of milk, salt, and pepper.",
      "Soften the spinach and cherry tomatoes in an oven-safe pan with a little oil.",
      "Pour in the egg mixture and cook gently until the edges start to set.",
      "Finish under the grill or with a lid until the center is just set.",
      "Rest for 2 minutes, then slice and serve warm.",
    ],
    "rice-bowl": [
      "Start the rice so it can steam while the chicken cooks.",
      "Season chicken thighs with salt, pepper, and minced garlic.",
      "Sear the chicken until browned, then cover and cook through.",
      "Slice the chicken and spoon it over rice with any pan juices.",
      "Add lime or cucumber if using, then serve immediately.",
    ],
    "yogurt-pasta": [
      "Boil pasta in salted water until just tender.",
      "Warm garlic and cherry tomatoes in a pan until the tomatoes soften.",
      "Whisk Greek yogurt with a splash of pasta water to make a smooth sauce.",
      "Toss pasta through the tomatoes, then fold in the yogurt sauce off the heat.",
      "Season generously and finish with parmesan if using.",
    ],
    curry: [
      "Cook the rice first and keep it covered.",
      "Warm garlic in oil until fragrant.",
      "Add chickpeas and a splash of water, then simmer until hot.",
      "Stir in curry paste or pantry spices if using.",
      "Serve the chickpeas over rice with any fresh toppings you have.",
    ],
    "tomato-chickpea-pasta": [
      "Boil pasta in salted water and reserve a small cup of cooking water.",
      "Cook garlic and cherry tomatoes until jammy.",
      "Add chickpeas and warm them through.",
      "Toss in pasta with enough cooking water to coat everything.",
      "Season and serve with olive oil or cheese if available.",
    ],
    "yogurt-egg-bowl": [
      "Cook rice or warm leftover rice.",
      "Boil eggs until jammy, then cool briefly and peel.",
      "Stir garlic, salt, and pepper into Greek yogurt.",
      "Spoon yogurt over rice and top with halved eggs.",
      "Finish with herbs, chili oil, or any crunchy pantry topping.",
    ],
    "chicken-yogurt-flatbreads": [
      "Season chicken with garlic, salt, and pepper.",
      "Cook chicken until browned and cooked through, then slice.",
      "Stir Greek yogurt with garlic and a pinch of salt for sauce.",
      "Warm flatbreads and layer with chicken, yogurt sauce, and cucumber.",
      "Fold and serve while warm.",
    ],
    "tomato-shakshuka": [
      "Cook garlic and cherry tomatoes until saucy.",
      "Stir in paprika with salt and pepper.",
      "Make small wells in the sauce and crack in the eggs.",
      "Cover and cook until the whites are set and yolks are still soft.",
      "Serve straight from the pan.",
    ],
    "coconut-chickpea-curry": [
      "Start rice and keep it covered once cooked.",
      "Cook garlic and curry paste in oil until fragrant.",
      "Add chickpeas and coconut milk, then simmer until thickened.",
      "Taste and adjust salt, pepper, and acidity.",
      "Serve over rice.",
    ],
    "spinach-feta-pasta": [
      "Boil pasta in salted water and reserve some pasta water.",
      "Cook garlic in oil, then wilt the spinach.",
      "Toss pasta through the spinach with a splash of pasta water.",
      "Crumble in feta and stir until lightly creamy.",
      "Season and serve hot.",
    ],
  };
  const fallbackInstructions = [
    `Prep the ${recipe.ingredients.length > 3 ? `${recipe.ingredients.slice(0, 3).join(", ")} and the rest` : listJoin(recipe.ingredients)}.`,
    "Start with the ingredient that takes longest to cook, then build the rest around it.",
    "Cook aromatics or firm ingredients first, then add softer pantry items near the end.",
    "Taste and adjust salt, acidity, and texture before serving.",
    `Serve as a ${recipe.style.toLowerCase()} while it is fresh.`,
  ];

  return {
    ...recipe,
    prepNotes,
    instructions: recipeInstructions[recipe.id] || fallbackInstructions,
  };
}

function createLocalActionMessage(prompt: string, id: string, pantryNames: Set<string>): ChatMessage {
  const lowerPrompt = normalized(prompt);
  const actions: PantryAction[] = [];

  if (isClearPantryPrompt(prompt)) {
    actions.push({
      type: "clear",
      name: "Pantry",
      reason: "Removed every pantry item from your chat request.",
    });
  } else if (lowerPrompt.startsWith("remove ") || lowerPrompt.startsWith("delete ")) {
    const name = prompt.replace(/^(remove|delete)\s+/i, "").trim();

    if (name) {
      actions.push({
        type: "remove",
        name,
        reason: "Removed from your pantry from the chat request.",
      });
    }
  }

  if (lowerPrompt.startsWith("add ")) {
    const value = prompt.replace(/^add\s+/i, "").trim();
    // "2 bananas" -> 2 item bananas; "500 g rice" -> 500 g rice. Only known words count as units.
    const match = value.match(
      /^(\d+(?:\.\d+)?)?\s*(?:(g|kg|ml|l|lb|oz|cans?|bunch(?:es)?|cloves?|tubs?|packs?|bags?|bottles?|jars?|loaf|loaves)\s+)?(.+)$/i,
    );
    const quantity = match?.[1] ? Number(match[1]) : 1;
    const unit = match?.[2] || "item";
    const name = match?.[3]?.trim() || value;

    if (name) {
      actions.push({
        type: "add",
        name,
        quantity,
        unit,
        category: "Other",
        expiresIn: 14,
        location: "Pantry",
        reason: "Added from your chat request.",
      });
    }
  }

  if (actions.length > 0) {
    return {
      id,
      role: "assistant",
      text: "Done.",
      pantryActions: actions,
      source: "local",
    };
  }

  return createAssistantMessage(prompt, pantryNames, id);
}

export default function HomePage() {
  const [user, setUser] = useState<User | null>(null);
  const [authSession, setAuthSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authNotice, setAuthNotice] = useState("");
  const [activeTab, setActiveTab] = useState<TabId>("home");
  const [pantry, setPantry] = useState<PantryItem[]>([]);
  const [pantryLoaded, setPantryLoaded] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const [syncMessage, setSyncMessage] = useState("");
  const [query, setQuery] = useState("");
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [receiptName, setReceiptName] = useState("");
  const [scanItems, setScanItems] = useState<PantryItem[]>([]);
  const [scanError, setScanError] = useState("");
  const [scannedBarcode, setScannedBarcode] = useState("");
  const [selectedCookingRecipe, setSelectedCookingRecipe] = useState<CookingRecipe | null>(null);
  const [scanComplete, setScanComplete] = useState(true);
  const [receiptAdded, setReceiptAdded] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const lastSavedPantryRef = useRef("");

  const pantryNames = useMemo(
    () => new Set(pantry.map((item) => normalized(item.name))),
    [pantry],
  );

  const expiringItems = useMemo(
    () =>
      [...pantry]
        .filter((item) => item.expiresIn <= 5)
        .sort((a, b) => a.expiresIn - b.expiresIn),
    [pantry],
  );

  const filteredPantry = useMemo(() => {
    const normalizedQuery = normalized(query);
    return pantry
      .filter((item) =>
        [item.name, item.category, item.location]
          .map(normalized)
          .some((value) => value.includes(normalizedQuery)),
      )
      .sort((a, b) => a.expiresIn - b.expiresIn);
  }, [pantry, query]);

  const recipeMatches = useMemo(
    () =>
      recipes.map((recipe) => {
        const available = recipe.ingredients.filter((ingredient) =>
          pantryNames.has(ingredient),
        );
        // Only required ingredients count as missing; optional extras stay in optionalMissing.
        const missing = recipe.ingredients.filter(
          (ingredient) => !pantryNames.has(ingredient),
        );
        const match = Math.round((available.length / recipe.ingredients.length) * 100);

        return {
          ...recipe,
          available,
          missing,
          match,
        };
      }),
    [pantryNames],
  );

  // A saved theme is applied in <head>; bring the browser bar colour in line with it.
  useEffect(() => {
    if (document.documentElement.hasAttribute("data-theme")) {
      syncThemeColor();
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function restoreSession() {
      const storedSession = readStoredAuthSession();

      if (!storedSession) {
        setAuthReady(true);
        return;
      }

      if (!shouldRefreshSession(storedSession)) {
        setAuthSession(storedSession);
        setUser(storedSession.user);
        setAuthReady(true);
        return;
      }

      try {
        const data = await apiRequest<AuthApiResponse>(
          "/api/auth",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              action: "refresh",
              refreshToken: storedSession.refresh_token,
            }),
          },
          "Could not restore your session.",
        );

        if (!isMounted) {
          return;
        }

        if (data.session) {
          saveAuthSession(data.session);
          setAuthSession(data.session);
          setUser(data.session.user);
        } else {
          saveAuthSession(null);
        }
      } catch (error) {
        if (!isMounted) {
          return;
        }

        saveAuthSession(null);
        setAuthError(error instanceof Error ? error.message : "Please sign in again.");
      } finally {
        if (isMounted) {
          setAuthReady(true);
        }
      }
    }

    restoreSession();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isActive = true;

    if (!user || !authSession) {
      lastSavedPantryRef.current = "";
      return;
    }

    const userId = user.id;

    async function loadUserPantry() {
      setPantryLoaded(false);
      setSyncStatus("loading");
      setSyncMessage("Loading pantry");
      const localPantry = loadLocalPantry(userId);

      let response: PantryApiResponse;

      try {
        response = await apiRequest<PantryApiResponse>(
          "/api/pantry",
          {
            headers: authHeaders(authSession),
          },
          "Could not load pantry.",
        );
      } catch (error) {
        if (!isActive) {
          return;
        }

        lastSavedPantryRef.current = serializePantry(localPantry);
        setPantry(localPantry);
        setPantryLoaded(true);
        setSyncStatus("error");
        setSyncMessage(pantrySyncErrorMessage(error as SupabasePantryError));
        return;
      }

      if (!isActive) {
        return;
      }

      const cloudPantry = (response.items || []).map((row) => pantryRowToItem(row));
      const nextPantry = cloudPantry.length > 0 ? cloudPantry : localPantry;
      lastSavedPantryRef.current = serializePantry(cloudPantry);
      setPantry(nextPantry);
      setPantryLoaded(true);
      setSyncStatus("saved");
      setSyncMessage(cloudPantry.length > 0 ? "Pantry synced" : "Local pantry ready");
    }

    loadUserPantry();

    return () => {
      isActive = false;
    };
  }, [authSession, user]);

  useEffect(() => {
    if (!user || !authSession || !pantryLoaded) {
      return;
    }

    const nextSavedPantry = serializePantry(pantry);
    saveLocalPantry(user.id, pantry);

    if (nextSavedPantry === lastSavedPantryRef.current) {
      return;
    }

    const timeout = window.setTimeout(() => {
      setSyncStatus("saving");
      setSyncMessage("Saving pantry");

      replaceSupabasePantry(authSession, pantry)
        .then(() => {
          lastSavedPantryRef.current = nextSavedPantry;
          setSyncStatus("saved");
          setSyncMessage("Pantry synced");
        })
        .catch((error: Error) => {
          setSyncStatus("error");
          setSyncMessage(pantrySyncErrorMessage(error));
        });
    }, 450);

    return () => window.clearTimeout(timeout);
  }, [authSession, pantry, pantryLoaded, user]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      if (contentRef.current) {
        contentRef.current.scrollTop = 0;
      }
    });

    return () => window.cancelAnimationFrame(frame);
  }, [activeTab]);

  function changeTab(tab: TabId) {
    if (contentRef.current) {
      contentRef.current.scrollTop = 0;
    }

    setActiveTab(tab);
    window.requestAnimationFrame(() => {
      if (contentRef.current) {
        contentRef.current.scrollTop = 0;
      }
    });
  }

  async function handleAuth(mode: AuthMode, email: string, password: string) {
    setAuthLoading(true);
    setAuthError("");
    setAuthNotice("");

    try {
      const data = await apiRequest<AuthApiResponse>(
        "/api/auth",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: mode,
            email,
            password,
            redirectTo: window.location.origin,
          }),
        },
        mode === "sign-up" ? "Could not create account." : "Could not sign in.",
      );

      if (data.session) {
        saveAuthSession(data.session);
        setAuthSession(data.session);
        setUser(data.session.user);
        setAuthNotice("Signed in.");
      } else if (mode === "sign-up") {
        setAuthNotice("Check your email to confirm your account, then sign in.");
      }
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Authentication failed.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleResendConfirmation(email: string) {
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      setAuthError("Enter your email first.");
      return;
    }

    setAuthLoading(true);
    setAuthError("");
    setAuthNotice("");

    try {
      await apiRequest<AuthApiResponse>(
        "/api/auth",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "resend-confirmation",
            email: trimmedEmail,
            redirectTo: window.location.origin,
          }),
        },
        "Could not resend the confirmation email.",
      );

      setAuthNotice("Sent a fresh confirmation email for this app URL.");
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Could not resend confirmation.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleSignOut() {
    setAuthLoading(true);

    if (authSession) {
      await apiRequest<AuthApiResponse>(
        "/api/auth",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...authHeaders(authSession),
          },
          body: JSON.stringify({
            action: "sign-out",
          }),
        },
        "Could not sign out cleanly.",
      ).catch(() => undefined);
    }

    saveAuthSession(null);
    setAuthSession(null);
    setUser(null);
    setPantry([]);
    setPantryLoaded(false);
    setSyncStatus("idle");
    setSyncMessage("");
    lastSavedPantryRef.current = "";
    setAuthLoading(false);
  }

  function addStarterPantry() {
    setPantry(pantrySeed.map((item) => ({ ...item, color: colorForCategory(item.category) })));
    changeTab("pantry");
  }

  function updateQuantity(id: string, delta: number) {
    setPantry((items) =>
      items.flatMap((item) => {
        if (item.id !== id) {
          return [item];
        }

        const quantity = Number((item.quantity + delta).toFixed(1));

        return quantity > 0 ? [{ ...item, quantity }] : [];
      }),
    );
  }

  function setQuantity(id: string, nextQuantity: number) {
    if (!Number.isFinite(nextQuantity)) {
      return;
    }

    const quantity = Number(nextQuantity.toFixed(2));

    setPantry((items) =>
      items.flatMap((item) => {
        if (item.id !== id) {
          return [item];
        }

        return quantity > 0 ? [{ ...item, quantity }] : [];
      }),
    );
  }

  function applyPantryActions(actions: PantryAction[]) {
    if (actions.length === 0) {
      return;
    }

    setPantry((items) => {
      const next = [...items];

      for (const action of actions) {
        if (action.type === "clear") {
          next.length = 0;
          continue;
        }

        const actionName = normalized(action.name);
        const existingIndex = next.findIndex((item) => normalized(item.name) === actionName);

        if (action.type === "remove") {
          if (existingIndex >= 0) {
            next.splice(existingIndex, 1);
          }

          continue;
        }

        if (existingIndex >= 0) {
          const existing = next[existingIndex];
          const category = action.category || existing.category;
          const quantity =
            action.type === "add"
              ? Number((existing.quantity + (action.quantity ?? 1)).toFixed(1))
              : action.quantity ?? existing.quantity;

          if (quantity <= 0) {
            next.splice(existingIndex, 1);
            continue;
          }

          next[existingIndex] = {
            ...existing,
            quantity,
            unit: action.unit || existing.unit,
            category,
            location: action.location || existing.location,
            expiresIn: action.expiresIn ?? existing.expiresIn,
            color: colorForCategory(category),
          };
        } else {
          const category = action.category || "Other";
          next.unshift({
            id: idFromName(action.name),
            name: sentenceCase(action.name.trim()),
            category,
            quantity: action.quantity ?? 1,
            unit: action.unit || "item",
            expiresIn: action.expiresIn ?? 14,
            location: action.location || "Pantry",
            color: colorForCategory(category),
          });
        }
      }

      return next;
    });
  }

  async function handleReceiptUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    const input = event.currentTarget;

    setScannedBarcode("");
    setReceiptName(file.name);
    setScanItems([]);
    setScanError("");
    setScanComplete(false);
    setReceiptAdded(false);

    try {
      const imageDataUrl = await readFileAsDataUrl(file);
      const response = await fetch("/api/receipt-scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageDataUrl }),
      });
      const data = (await response.json()) as ReceiptScanResponse;

      if (!response.ok || !Array.isArray(data.items) || data.items.length === 0) {
        throw new Error(data.error || "No grocery items were found on this receipt.");
      }

      setReceiptName(data.storeName?.trim() || file.name);
      setScanItems(
        data.items
          .filter((item) => typeof item.name === "string" && item.name.trim())
          .map(createReceiptItem),
      );
    } catch (error) {
      setScanError(error instanceof Error ? error.message : "Could not read this receipt.");
    } finally {
      setScanComplete(true);
      input.value = "";
    }
  }

  function handleBarcodeDetected(detectedItem: DetectedBarcodeItem) {
    const barcode = detectedItem.barcode.trim();

    if (!barcode) {
      return;
    }

    setScannedBarcode(barcode);
    setScanError("");
    setReceiptName(detectedItem.productName?.trim() || `Barcode ${barcode}`);
    setScanItems([createBarcodeItem(detectedItem)]);
    setScanComplete(true);
    setReceiptAdded(false);
  }

  function removeScanItem(itemId: string) {
    setScanItems((items) => items.filter((item) => item.id !== itemId));
    setReceiptAdded(false);
  }

  function addReceiptItems() {
    if (receiptAdded || scanItems.length === 0) {
      return;
    }

    setPantry((items) => {
      const next = [...items];

      for (const scanItem of scanItems) {
        const existingIndex = next.findIndex(
          (item) => item.id === scanItem.id || normalized(item.name) === normalized(scanItem.name),
        );

        if (existingIndex >= 0) {
          const existing = next[existingIndex];
          next[existingIndex] = {
            ...existing,
            quantity: Number((existing.quantity + scanItem.quantity).toFixed(2)),
            expiresIn: Math.min(existing.expiresIn, scanItem.expiresIn),
          };
          continue;
        }

        next.unshift(scanItem);
      }

      return next;
    });
    setReceiptAdded(true);
    changeTab("pantry");
  }

  async function askAi(prompt: string) {
    const trimmedPrompt = prompt.trim();

    if (!trimmedPrompt) {
      return;
    }

    const userMessageId = `user-${Date.now()}`;
    const assistantMessageId = `assistant-${Date.now()}`;

    setChatMessages((messages) => [
      ...messages,
      {
        id: userMessageId,
        role: "user",
        text: trimmedPrompt,
      },
      {
        id: assistantMessageId,
        role: "assistant",
        text: "Checking your pantry",
        loading: true,
        source: "gemini",
      },
    ]);
    setChatInput("");
    changeTab("chat");

    const deterministicAction = createLocalActionMessage(
      trimmedPrompt,
      assistantMessageId,
      pantryNames,
    );

    if (deterministicAction.pantryActions?.some((action) => action.type === "clear")) {
      applyPantryActions(deterministicAction.pantryActions);
      setChatMessages((messages) =>
        messages.map((message) =>
          message.id === assistantMessageId
            ? {
                ...deterministicAction,
                text: "Cleared every item from your pantry.",
              }
            : message,
        ),
      );
      return;
    }

    try {
      const response = await fetch("/api/recipe-chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: trimmedPrompt,
          pantry: pantry.map((item) => ({
            name: item.name,
            quantity: item.quantity,
            unit: item.unit,
            category: item.category,
            expiresIn: item.expiresIn,
            location: item.location,
          })),
        }),
      });

      const data = (await response.json()) as {
        error?: string;
        text?: string;
        ready?: AiRecommendation[];
        stretch?: AiRecommendation[];
        pantryActions?: PantryAction[];
        shoppingList?: ShoppingSuggestion[];
        nutritionNotes?: string[];
      };

      if (!response.ok) {
        throw new Error(data.error || `Gemini request failed (${response.status}).`);
      }

      if (!data.text) {
        throw new Error("Gemini response did not include a reply");
      }
      const geminiText = data.text;
      const geminiReady = data.ready || [];
      const geminiStretch = data.stretch || [];
      const geminiPantryActions = data.pantryActions || [];
      const geminiShoppingList = data.shoppingList || [];
      const geminiNutritionNotes = data.nutritionNotes || [];

      applyPantryActions(geminiPantryActions);

      setChatMessages((messages) =>
        messages.map((message) =>
          message.id === assistantMessageId
            ? {
                id: assistantMessageId,
                role: "assistant",
                text: geminiText,
                ready: geminiReady,
                stretch: geminiStretch,
                pantryActions: geminiPantryActions,
                shoppingList: geminiShoppingList,
                nutritionNotes: geminiNutritionNotes,
                source: "gemini",
              }
            : message,
        ),
      );
    } catch (error) {
      const fallback = createLocalActionMessage(trimmedPrompt, assistantMessageId, pantryNames);
      console.warn(
        "Recipe chat fell back to local answers:",
        error instanceof Error ? error.message : error,
      );

      applyPantryActions(fallback.pantryActions || []);

      setChatMessages((messages) =>
        messages.map((message) =>
          message.id === assistantMessageId
            ? {
                ...fallback,
                text:
                  fallback.pantryActions && fallback.pantryActions.length > 0
                    ? "I couldn't reach the assistant, so I made the change here."
                    : `I couldn't reach the assistant, so these come from Cauldron's own recipes. ${fallback.text}`,
              }
            : message,
        ),
      );
    }
  }

  function handleChatSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    askAi(chatInput);
  }

  function startCooking(recipe: RecipeMatch) {
    setSelectedCookingRecipe(buildCookingRecipe(recipe));
    changeTab("recipes");
  }

  function stopCooking() {
    setSelectedCookingRecipe(null);
    if (contentRef.current) {
      contentRef.current.scrollTop = 0;
    }
  }

  if (!authReady) {
    return <LoadingScreen />;
  }

  if (!user) {
    return (
      <AuthScreen
        error={authError}
        loading={authLoading}
        notice={authNotice}
        onResendConfirmation={handleResendConfirmation}
        onSubmit={handleAuth}
      />
    );
  }

  const syncLabel =
    syncStatus === "loading"
      ? "Loading your pantry"
      : syncStatus === "saving"
        ? "Saving"
        : syncStatus === "error"
          ? "Not synced. Saved on this device."
          : "";

  return (
    <AppShell>
      <header className="flex items-center justify-between gap-4 px-5 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <h1 className="text-2xl font-bold leading-tight text-ink">Cauldron</h1>
        <p className="ml-auto min-w-0 truncate font-sans text-xs text-ink-muted" role="status">
          {syncLabel}
        </p>
        <FloatingActionMenu
          className="shrink-0"
          label="Menu"
          options={[
            {
              label: "Settings",
              Icon: <Settings className="h-4 w-4" />,
              onClick: () => setSettingsOpen(true),
            },
            {
              label: "Log out",
              Icon: <LogOut className="h-4 w-4" />,
              onClick: () => {
                if (!authLoading) {
                  handleSignOut();
                }
              },
            },
          ]}
        />
      </header>

      {settingsOpen && <SettingsDialog onClose={() => setSettingsOpen(false)} />}

      <div
        ref={contentRef}
        data-testid="app-scroll"
        className="flex-1 overflow-y-auto px-5 pb-6 pt-3"
      >
        {activeTab === "home" && (
          <HomeScreen
            pantryCount={pantry.length}
            loading={syncStatus === "loading"}
            expiringItems={expiringItems}
            recipeMatches={recipeMatches}
            onAddStarterPantry={addStarterPantry}
            onCookRecipe={startCooking}
            onPantry={() => changeTab("pantry")}
            onScan={() => changeTab("scan")}
          />
        )}

        {activeTab === "pantry" && (
          <PantryScreen
            items={filteredPantry}
            loading={syncStatus === "loading"}
            query={query}
            syncError={syncStatus === "error" ? syncMessage : ""}
            totalCount={pantry.length}
            onAddStarterPantry={addStarterPantry}
            onQueryChange={setQuery}
            onQuantityChange={updateQuantity}
            onQuantitySet={setQuantity}
          />
        )}

        {activeTab === "scan" && (
          <ScanScreen
            receiptName={receiptName}
            scanError={scanError}
            scanItems={scanItems}
            scanComplete={scanComplete}
            receiptAdded={receiptAdded}
            scannedBarcode={scannedBarcode}
            onUpload={handleReceiptUpload}
            onBarcodeDetected={handleBarcodeDetected}
            onRemoveScanItem={removeScanItem}
            onAddReceipt={addReceiptItems}
          />
        )}

        {activeTab === "chat" && (
          <ChatScreen
            input={chatInput}
            messages={chatMessages}
            pantryCount={pantry.length}
            onCookRecipe={startCooking}
            onInputChange={setChatInput}
            onSubmit={handleChatSubmit}
            onPromptSelect={askAi}
          />
        )}

        {activeTab === "recipes" && (
          <RecipeScreen
            recipeMatches={recipeMatches}
            selectedRecipe={selectedCookingRecipe}
            onCookRecipe={startCooking}
            onStopCooking={stopCooking}
          />
        )}
      </div>

      <nav
        aria-label="Main"
        className="border-t border-line bg-surface px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5"
      >
        <div className="grid grid-cols-5">
          {tabItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                aria-current={isActive ? "page" : undefined}
                className={`flex h-14 flex-col items-center justify-center gap-1 font-sans text-xs font-semibold transition-colors ${
                  isActive ? "text-brand" : "text-ink-muted hover:text-ink"
                }`}
                onClick={() => changeTab(item.id)}
              >
                <span
                  className={`grid h-7 w-12 place-items-center rounded-full transition-colors ${
                    isActive ? "bg-brand-soft" : ""
                  }`}
                >
                  <Icon size={20} strokeWidth={isActive ? 2.4 : 1.9} />
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </AppShell>
  );
}

function SettingsDialog({ onClose }: { onClose: () => void }) {
  // Only mounted after a tap, so reading the document here is safe.
  const [dark, setDark] = useState(() => getEffectiveTheme() === "dark");
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();

    function handleKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  function toggleDark() {
    const next = !dark;
    setDark(next);
    applyTheme(next ? "dark" : "light");
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 px-4 py-5 sm:items-center"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        aria-labelledby="settings-title"
        aria-modal="true"
        className="w-full max-w-[400px] rounded-lg bg-ground p-5 text-ink shadow-2xl shadow-black/25"
        role="dialog"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="settings-title" className="text-2xl font-bold">
            Settings
          </h2>
          <button
            ref={closeRef}
            aria-label="Close settings"
            className="btn btn-icon -mr-2 text-ink-muted"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        <div className="list mt-4">
          <button
            aria-checked={dark}
            className="flex min-h-14 w-full items-center justify-between gap-4 px-4 py-3 text-left"
            role="switch"
            type="button"
            onClick={toggleDark}
          >
            <span>
              <span className="block font-semibold">Dark mode</span>
              <span className="block font-sans text-sm text-ink-muted">
                Starts from your device setting.
              </span>
            </span>
            <span
              aria-hidden="true"
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-150 ${
                dark ? "bg-brand" : "bg-line-strong"
              }`}
            >
              <span
                className={`absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-surface shadow-card transition-transform duration-150 motion-reduce:transition-none ${
                  dark ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

// Edge to edge on a phone; a plain centred column on wider screens. No drawn device frame.
function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-ground sm:bg-surface-sunk">
      <div className="relative mx-auto flex h-dvh w-full max-w-[440px] flex-col overflow-hidden bg-ground text-ink sm:border-x sm:border-line">
        {children}
      </div>
    </div>
  );
}

function LoadingScreen() {
  return (
    <AppShell>
      <div className="grid flex-1 place-items-center">
        <div className="text-center">
          <p className="font-serif text-5xl font-bold text-brand">Cauldron</p>
          <p className="mt-4 flex items-center justify-center gap-2 font-sans text-sm text-ink-muted">
            <RefreshCw className="animate-spin motion-reduce:animate-none" size={15} />
            Opening your pantry
          </p>
        </div>
      </div>
    </AppShell>
  );
}

function AuthScreen({
  error,
  loading,
  notice,
  onResendConfirmation,
  onSubmit,
}: {
  error: string;
  loading: boolean;
  notice: string;
  onResendConfirmation: (email: string) => void;
  onSubmit: (mode: AuthMode, email: string, password: string) => void;
}) {
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const isSignUp = mode === "sign-up";

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(mode, email.trim(), password);
  }

  return (
    <AppShell>
      <div className="flex flex-1 flex-col overflow-y-auto px-6 pb-8 pt-[max(3.5rem,env(safe-area-inset-top))]">
        <h1 className="text-5xl font-bold text-brand">Cauldron</h1>
        <p className="mt-3 text-lg leading-7 text-ink-muted">
          Know what is in your kitchen, and cook it before it goes off.
        </p>

        <form className="mt-10 space-y-5" onSubmit={handleSubmit}>
          <div className="grid grid-cols-2 rounded-md bg-surface-sunk p-1">
            {(["sign-in", "sign-up"] as const).map((value) => (
              <button
                key={value}
                aria-pressed={mode === value}
                className={`h-11 rounded-sm font-sans text-sm font-semibold transition-colors ${
                  mode === value ? "bg-surface text-ink shadow-card" : "text-ink-muted hover:text-ink"
                }`}
                type="button"
                onClick={() => setMode(value)}
              >
                {value === "sign-in" ? "Sign in" : "Create account"}
              </button>
            ))}
          </div>

          <div>
            <label className="font-sans text-sm font-semibold text-ink" htmlFor="auth-email">
              Email
            </label>
            <input
              id="auth-email"
              className="field mt-1.5"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>

          <div>
            <label className="font-sans text-sm font-semibold text-ink" htmlFor="auth-password">
              Password
            </label>
            <input
              id="auth-password"
              className="field mt-1.5"
              type="password"
              autoComplete={isSignUp ? "new-password" : "current-password"}
              aria-describedby={isSignUp ? "auth-password-hint" : undefined}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={6}
              required
            />
            {isSignUp && (
              <p id="auth-password-hint" className="mt-1.5 font-sans text-sm text-ink-muted">
                At least 6 characters.
              </p>
            )}
          </div>

          {error && (
            <p className="rounded-md bg-urgent-soft px-4 py-3 font-sans text-sm text-urgent" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className="rounded-md bg-fresh-soft px-4 py-3 font-sans text-sm text-fresh" role="status">
              {notice}
            </p>
          )}

          <button className="btn btn-primary h-12 w-full" type="submit" disabled={loading}>
            {loading && <RefreshCw className="animate-spin motion-reduce:animate-none" size={16} />}
            {isSignUp ? "Create account" : "Sign in"}
          </button>

          {isSignUp && (
            <button
              className="btn btn-quiet w-full"
              type="button"
              disabled={loading}
              onClick={() => onResendConfirmation(email)}
            >
              Resend the confirmation email
            </button>
          )}
        </form>

        <p className="mt-auto pt-10 font-sans text-sm text-ink-muted">
          Your pantry is only visible to your account.
        </p>
      </div>
    </AppShell>
  );
}

function sortRecipes<T extends RecipeMatch>(recipes: T[]) {
  return [...recipes].sort(
    (a, b) => a.missing.length - b.missing.length || b.match - a.match,
  );
}

function HomeScreen({
  pantryCount,
  loading,
  expiringItems,
  recipeMatches,
  onAddStarterPantry,
  onCookRecipe,
  onPantry,
  onScan,
}: {
  pantryCount: number;
  loading: boolean;
  expiringItems: PantryItem[];
  recipeMatches: RecipeMatch[];
  onAddStarterPantry: () => void;
  onCookRecipe: (recipe: RecipeMatch) => void;
  onPantry: () => void;
  onScan: () => void;
}) {
  if (loading) {
    return <p className="pt-4 text-ink-muted">Loading your pantry.</p>;
  }

  if (pantryCount === 0) {
    return (
      <section className="pt-6">
        <h2 className="text-3xl font-bold leading-tight">Your pantry is empty</h2>
        <p className="mt-3 leading-7 text-ink-muted">
          Photograph a grocery receipt and Cauldron lists what you bought and roughly when each
          thing goes off.
        </p>
        <div className="mt-6 grid gap-3">
          <button className="btn btn-primary h-12" onClick={onScan}>
            <Camera size={18} />
            Scan a receipt
          </button>
          <button className="btn btn-secondary h-12" onClick={onAddStarterPantry}>
            Try it with sample items
          </button>
        </div>
      </section>
    );
  }

  const bestRecipe = sortRecipes(recipeMatches)[0];
  const canSuggest = bestRecipe && bestRecipe.available.length > 0;
  const usesUp = canSuggest
    ? expiringItems
        .filter((item) => bestRecipe.available.includes(normalized(item.name)))
        .map((item) => item.name.toLowerCase())
    : [];

  return (
    <div className="space-y-8">
      {canSuggest && (
        <section className="rounded-lg bg-oxblood p-5 text-on-oxblood">
          <p className="font-sans text-sm font-semibold text-oxblood-muted">Cook tonight</p>
          <h2 className="mt-1 text-2xl font-bold leading-tight">{bestRecipe.name}</h2>
          <p className="mt-2 leading-6 text-oxblood-muted">
            {bestRecipe.time}
            {bestRecipe.missing.length === 0
              ? ", and you have everything."
              : `. You'll need ${listJoin(bestRecipe.missing)}.`}
            {usesUp.length > 0 && ` Uses up the ${listJoin(usesUp)}.`}
          </p>
          <button
            className="btn btn-inverse mt-5 h-12 w-full"
            onClick={() => onCookRecipe(bestRecipe)}
          >
            Start cooking
          </button>
        </section>
      )}

      <section>
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-xl font-bold">Use these first</h2>
          <button className="btn btn-quiet -mr-2" onClick={onPantry}>
            See pantry
          </button>
        </div>
        {expiringItems.length === 0 ? (
          <p className="mt-1 text-ink-muted">Nothing goes off in the next five days.</p>
        ) : (
          <>
            <p className="font-sans text-sm text-ink-muted">
              {expiringItems.length === 1
                ? "1 item goes off in the next five days."
                : `${expiringItems.length} items go off in the next five days.`}
            </p>
            <ul className="list mt-3">
              {expiringItems.slice(0, 5).map((item) => (
                <ExpiryRow key={item.id} item={item} />
              ))}
            </ul>
          </>
        )}
      </section>

      <button className="btn btn-secondary h-12 w-full" onClick={onScan}>
        <Camera size={18} />
        Scan a receipt
      </button>
    </div>
  );
}

function PantryScreen({
  items,
  loading,
  query,
  syncError,
  totalCount,
  onAddStarterPantry,
  onQueryChange,
  onQuantityChange,
  onQuantitySet,
}: {
  items: PantryItem[];
  loading: boolean;
  query: string;
  syncError: string;
  totalCount: number;
  onAddStarterPantry: () => void;
  onQueryChange: (value: string) => void;
  onQuantityChange: (id: string, delta: number) => void;
  onQuantitySet: (id: string, quantity: number) => void;
}) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-3xl font-bold leading-tight">Pantry</h2>
        <p className="font-sans text-sm text-ink-muted">
          {totalCount === 1 ? "1 item" : `${totalCount} items`}, soonest to go off first
        </p>
      </div>

      {totalCount > 0 && (
        <label className="relative block">
          <span className="sr-only">Search the pantry</span>
          <Search
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted"
            size={18}
          />
          <input
            className="field pl-11"
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Name, category or where it's kept"
          />
        </label>
      )}

      {syncError && (
        <p className="rounded-md bg-urgent-soft px-4 py-3 font-sans text-sm text-urgent" role="alert">
          {syncError}
        </p>
      )}

      {loading && <p className="text-ink-muted">Loading your pantry.</p>}

      {!loading && items.length > 0 && (
        <ul className="list">
          {items.map((item) => (
            <IngredientRow
              key={item.id}
              item={item}
              onQuantityChange={onQuantityChange}
              onQuantitySet={onQuantitySet}
            />
          ))}
        </ul>
      )}

      {!loading && items.length === 0 && totalCount === 0 && (
        <div className="pt-2">
          <p className="leading-7 text-ink-muted">
            Nothing here yet. Scan a receipt, or tell Cauldron what you bought in Ask.
          </p>
          <button className="btn btn-secondary mt-4" onClick={onAddStarterPantry}>
            <Plus size={17} />
            Add sample items
          </button>
        </div>
      )}

      {!loading && items.length === 0 && totalCount > 0 && (
        <p className="text-ink-muted">Nothing matches &ldquo;{query}&rdquo;.</p>
      )}
    </div>
  );
}

function ScanScreen({
  receiptName,
  scanError,
  scanItems,
  scanComplete,
  receiptAdded,
  scannedBarcode,
  onUpload,
  onBarcodeDetected,
  onRemoveScanItem,
  onAddReceipt,
}: {
  receiptName: string;
  scanError: string;
  scanItems: PantryItem[];
  scanComplete: boolean;
  receiptAdded: boolean;
  scannedBarcode: string;
  onUpload: (event: ChangeEvent<HTMLInputElement>) => void;
  onBarcodeDetected: (detectedItem: DetectedBarcodeItem) => void;
  onRemoveScanItem: (itemId: string) => void;
  onAddReceipt: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectorRef = useRef<BarcodeDetectorShape | null>(null);
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const [scannerStatus, setScannerStatus] = useState<
    "idle" | "starting" | "scanning" | "reviewing" | "found" | "unsupported" | "blocked" | "error"
  >("idle");
  const isSearchingBarcode = scannerStatus === "reviewing";
  const confirmationItem = scannedBarcode ? scanItems[0] : undefined;
  const confirmationNutritionFacts = confirmationItem?.nutrition
    ? [
        confirmationItem.nutrition.calories === undefined
          ? undefined
          : { label: "Calories", value: `${formatNutritionNumber(confirmationItem.nutrition.calories)} kcal` },
        { label: "Protein", value: formatNutritionGrams(confirmationItem.nutrition.protein) },
        { label: "Carbs", value: formatNutritionGrams(confirmationItem.nutrition.carbs) },
        { label: "Fat", value: formatNutritionGrams(confirmationItem.nutrition.fat) },
      ].filter((fact): fact is { label: string; value: string } => Boolean(fact?.value))
    : [];

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    detectorRef.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }

  function detectedBarcodeFromResponse(
    data: Partial<DetectedBarcodeItem>,
    fallbackBarcode: string,
  ): DetectedBarcodeItem {
    return {
      barcode: typeof data.barcode === "string" && data.barcode.trim() ? data.barcode : fallbackBarcode,
      productName: typeof data.productName === "string" ? data.productName : undefined,
      category: typeof data.category === "string" ? data.category : undefined,
      quantity: typeof data.quantity === "number" ? data.quantity : undefined,
      unit: typeof data.unit === "string" ? data.unit : undefined,
      expiresIn: typeof data.expiresIn === "number" ? data.expiresIn : undefined,
      brand: typeof data.brand === "string" ? data.brand : undefined,
      matchedBarcode: typeof data.matchedBarcode === "string" ? data.matchedBarcode : undefined,
      nutrition: data.nutrition,
      productImageUrl: typeof data.productImageUrl === "string" ? data.productImageUrl : undefined,
      lookupSource: data.lookupSource,
      lookupStatus: data.lookupStatus,
      lookupMessage: typeof data.lookupMessage === "string" ? data.lookupMessage : undefined,
    };
  }

  async function lookupBarcodeItem(detectedItem: DetectedBarcodeItem) {
    if (detectedItem.lookupStatus === "found") {
      return detectedItem;
    }

    const barcode = detectedItem.barcode.trim();

    if (!barcode) {
      return detectedItem;
    }

    try {
      const response = await fetch("/api/barcode-scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ barcode }),
      });
      const data = (await response.json()) as Partial<DetectedBarcodeItem> & {
        error?: string;
      };

      if (!response.ok || typeof data.barcode !== "string" || !data.barcode.trim()) {
        return detectedItem;
      }

      return detectedBarcodeFromResponse(data, barcode);
    } catch {
      return detectedItem;
    }
  }

  async function confirmBarcodeRead(detectedItem: DetectedBarcodeItem) {
    setScannerStatus("reviewing");
    const enrichedItem = await lookupBarcodeItem(detectedItem);
    onBarcodeDetected(enrichedItem);
    setScannerStatus("found");
    setConfirmationOpen(true);
  }

  async function startCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setScannerStatus("unsupported");
      return;
    }

    try {
      setScannerStatus("starting");
      detectorRef.current = window.BarcodeDetector ? new window.BarcodeDetector() : null;

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: "environment" },
          height: { ideal: 720 },
          width: { ideal: 1280 },
        },
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setScannerStatus("scanning");
    } catch (error) {
      stopCamera();
      setScannerStatus(error instanceof DOMException && error.name === "NotAllowedError" ? "blocked" : "error");
    }
  }

  async function extractCameraFrame() {
    const video = videoRef.current;

    if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
      setScannerStatus("error");
      return;
    }

    try {
      setScannerStatus("reviewing");
      const nativeBarcode = detectorRef.current
        ? await detectorRef.current
            .detect(video)
            .then((barcodes) => barcodes.find((result) => result.rawValue)?.rawValue || "")
            .catch(() => "")
        : "";

      if (nativeBarcode) {
        stopCamera();
        await confirmBarcodeRead({ barcode: nativeBarcode });
        return;
      }

      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext("2d");

      if (!context) {
        setScannerStatus("error");
        return;
      }

      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const response = await fetch("/api/barcode-scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageDataUrl: canvas.toDataURL("image/jpeg", 0.82) }),
      });
      const data = (await response.json()) as Partial<DetectedBarcodeItem> & {
        error?: string;
      };

      if (!response.ok || typeof data.barcode !== "string" || !data.barcode.trim()) {
        setScannerStatus("scanning");
        return;
      }

      stopCamera();
      await confirmBarcodeRead(detectedBarcodeFromResponse(data, data.barcode));
    } catch {
      setScannerStatus("error");
    }
  }

  function handleBarcodeOpen() {
    if (scannerStatus !== "starting" && scannerStatus !== "reviewing") {
      startCamera();
    }
  }

  function closeCamera() {
    stopCamera();
    setScannerStatus("idle");
  }

  const cameraMessage = {
    idle: "",
    starting: "Opening the camera.",
    scanning: "",
    reviewing: "",
    found: "",
    unsupported: "This browser can't use the camera. Try Chrome or Safari on your phone.",
    blocked: "Camera access is blocked. Allow it in your browser settings, then try again.",
    error: "Couldn't read a barcode. Try again with more light, or hold the phone steadier.",
  }[scannerStatus];
  const cameraIsError =
    scannerStatus === "unsupported" || scannerStatus === "blocked" || scannerStatus === "error";
  const showCameraPreview =
    scannerStatus === "starting" ||
    scannerStatus === "scanning" ||
    scannerStatus === "reviewing";

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold leading-tight">Add groceries</h2>
        <p className="mt-1 leading-7 text-ink-muted">
          Photograph a receipt to add everything on it, or scan the barcode on one item.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="btn btn-primary h-14 cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--focus)]">
          <Camera size={18} />
          Receipt
          <input
            className="sr-only"
            type="file"
            accept="image/*"
            onChange={(event) => {
              stopCamera();
              setConfirmationOpen(false);
              setScannerStatus("idle");
              onUpload(event);
            }}
          />
        </label>
        <button
          className="btn btn-secondary h-14"
          disabled={showCameraPreview}
          onClick={handleBarcodeOpen}
        >
          <ScanLine size={18} />
          Barcode
        </button>
      </div>

      {showCameraPreview && (
        <div className="overflow-hidden rounded-lg bg-black">
          <video ref={videoRef} className="aspect-video w-full object-cover" muted playsInline />
          <div className="flex items-center justify-between gap-3 p-3">
            <p className="font-sans text-sm text-white">
              {scannerStatus === "scanning" ? "Hold the barcode inside the frame." : "Opening the camera."}
            </p>
            <div className="flex shrink-0 gap-2">
              <button
                aria-label="Close the camera"
                className="btn btn-icon text-white hover:bg-white/10"
                type="button"
                onClick={closeCamera}
              >
                <X size={18} />
              </button>
              <button
                className="btn btn-inverse"
                type="button"
                disabled={scannerStatus !== "scanning"}
                onClick={extractCameraFrame}
              >
                Read barcode
              </button>
            </div>
          </div>
        </div>
      )}

      {cameraMessage && (
        <p
          className={`font-sans text-sm ${cameraIsError ? "text-urgent" : "text-ink-muted"}`}
          role={cameraIsError ? "alert" : "status"}
        >
          {cameraMessage}
        </p>
      )}

      {!scanComplete && (
        <p className="flex items-center gap-2 font-sans text-sm text-ink-muted" role="status">
          <RefreshCw className="animate-spin motion-reduce:animate-none" size={15} />
          Reading {receiptName || "the receipt"}
        </p>
      )}

      {scanError && (
        <p className="rounded-md bg-urgent-soft px-4 py-3 font-sans text-sm text-urgent" role="alert">
          {scanError}
        </p>
      )}

      {isSearchingBarcode && (
        <div
          aria-live="polite"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 px-4 py-5 sm:items-center"
          role="status"
        >
          <div className="flex w-full max-w-[340px] items-center gap-3 rounded-lg bg-ground p-5 text-ink shadow-2xl shadow-black/25">
            <RefreshCw className="shrink-0 animate-spin text-brand motion-reduce:animate-none" size={20} />
            <p className="font-sans text-sm">Looking up this barcode on Open Food Facts.</p>
          </div>
        </div>
      )}

      {scanItems.length > 0 && (
        <section>
          <h2 className="text-xl font-bold">
            {scannedBarcode ? "Scanned item" : `From ${receiptName || "your receipt"}`}
          </h2>
          <p className="font-sans text-sm text-ink-muted">
            {scannedBarcode
              ? "Check the name before adding it."
              : "Remove anything that isn't food before adding."}
          </p>
          <ul className="list mt-3">
            {scanItems.map((item) => (
              <li key={item.id} className="flex items-center gap-3 py-2 pl-4 pr-2">
                <CategoryMark item={item} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{item.name}</p>
                  <p className="font-sans text-sm text-ink-muted">
                    {formatAmount(item)} · keeps about {item.expiresIn} days
                  </p>
                </div>
                <button
                  aria-label={`Remove ${item.name}`}
                  className="btn btn-icon text-ink-muted hover:bg-urgent-soft hover:text-urgent"
                  title={`Remove ${item.name}`}
                  type="button"
                  onClick={() => onRemoveScanItem(item.id)}
                >
                  <X size={18} />
                </button>
              </li>
            ))}
          </ul>
          <button
            className="btn btn-primary mt-4 h-12 w-full"
            disabled={receiptAdded}
            onClick={onAddReceipt}
          >
            {receiptAdded ? <Check size={18} /> : <Plus size={18} />}
            {receiptAdded
              ? "Added to pantry"
              : scanItems.length === 1
                ? "Add 1 item to pantry"
                : `Add ${scanItems.length} items to pantry`}
          </button>
        </section>
      )}

      {confirmationOpen && confirmationItem && (
        <div
          aria-labelledby="barcode-dialog-title"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 px-4 py-5 sm:items-center"
          role="dialog"
        >
          <div className="w-full max-w-[400px] rounded-lg bg-ground p-5 text-ink shadow-2xl shadow-black/25">
            <div className="flex items-start gap-3">
              <CategoryMark item={confirmationItem} large />
              <div className="min-w-0 flex-1">
                <h3 id="barcode-dialog-title" className="text-xl font-bold leading-tight">
                  {confirmationItem.name}
                </h3>
                <p className="mt-0.5 font-sans text-sm text-ink-muted">
                  {[confirmationItem.brand, confirmationItem.category].filter(Boolean).join(" · ")}
                </p>
              </div>
              <button
                aria-label="Close"
                className="btn btn-icon -mr-2 -mt-2 text-ink-muted"
                onClick={() => setConfirmationOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <p
              className={`mt-3 font-sans text-sm ${
                confirmationItem.lookupStatus === "found" ? "text-fresh" : "text-soon"
              }`}
            >
              {confirmationItem.lookupStatus === "found"
                ? "Found on Open Food Facts."
                : confirmationItem.lookupMessage ||
                  "Not on Open Food Facts. Check the name before adding it."}
            </p>

            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-4">
              <div>
                <dt className="label">Amount</dt>
                <dd className="mt-0.5 font-semibold">{formatAmount(confirmationItem)}</dd>
              </div>
              <div>
                <dt className="label">Keeps for</dt>
                <dd className="mt-0.5 font-semibold">About {confirmationItem.expiresIn} days</dd>
              </div>
              {confirmationNutritionFacts.map((fact) => (
                <div key={fact.label}>
                  <dt className="label">{fact.label}</dt>
                  <dd className="mt-0.5 font-semibold">{fact.value}</dd>
                </div>
              ))}
              {confirmationItem.nutrition?.nutriScore && (
                <div>
                  <dt className="label">Nutri-Score</dt>
                  <dd className="mt-0.5 font-semibold uppercase">
                    {confirmationItem.nutrition.nutriScore}
                  </dd>
                </div>
              )}
            </dl>
            {confirmationNutritionFacts.length > 0 && confirmationItem.nutrition?.basis && (
              <p className="mt-2 font-sans text-xs text-ink-muted">
                Nutrition {confirmationItem.nutrition.basis.toLowerCase()}
              </p>
            )}

            <div className="mt-5 grid grid-cols-2 gap-3">
              <button className="btn btn-secondary h-12" onClick={() => setConfirmationOpen(false)}>
                Review first
              </button>
              <button
                className="btn btn-primary h-12"
                onClick={() => {
                  setConfirmationOpen(false);
                  onAddReceipt();
                }}
              >
                Add to pantry
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ChatScreen({
  input,
  messages,
  pantryCount,
  onCookRecipe,
  onInputChange,
  onSubmit,
  onPromptSelect,
}: {
  input: string;
  messages: ChatMessage[];
  pantryCount: number;
  onCookRecipe: (recipe: RecipeMatch) => void;
  onInputChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onPromptSelect: (prompt: string) => void;
}) {
  const quickPrompts = ["What can I cook tonight?", "Add 2 bananas", "High-protein shopping list"];

  return (
    <div className="flex min-h-full flex-col">
      <div className="flex-1 space-y-6">
        {messages.length === 0 ? (
          <section>
            <h2 className="text-3xl font-bold leading-tight">Ask Cauldron</h2>
            <p className="mt-2 leading-7 text-ink-muted">
              {pantryCount > 0
                ? `Ask what to cook with your ${pantryCount} items, or tell me what you bought or used up and I'll change the pantry.`
                : "Tell me what you bought and I'll add it to the pantry, then ask what to cook."}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  className="btn btn-secondary rounded-full text-sm"
                  onClick={() => onPromptSelect(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </section>
        ) : (
          <h2 className="sr-only">Ask Cauldron</h2>
        )}

        {messages.map((message) => (
          <ChatMessageView key={message.id} message={message} onCookRecipe={onCookRecipe} />
        ))}
      </div>

      <form className="sticky bottom-0 -mx-5 mt-6 bg-ground px-5 pb-1 pt-3" onSubmit={onSubmit}>
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor="chat-input">
            Message Cauldron
          </label>
          <input
            id="chat-input"
            className="field min-w-0 flex-1"
            value={input}
            onChange={(event) => onInputChange(event.target.value)}
            placeholder="Add 2 bananas, or ask what to cook"
          />
          <button
            aria-label="Send"
            className="btn btn-primary btn-icon h-12 w-12"
            type="submit"
            disabled={!input.trim()}
          >
            <Send size={18} />
          </button>
        </div>
      </form>
    </div>
  );
}

function ChatMessageView({
  message,
  onCookRecipe,
}: {
  message: ChatMessage;
  onCookRecipe: (recipe: RecipeMatch) => void;
}) {
  if (message.role === "user") {
    return (
      <p className="ml-auto w-fit max-w-[85%] rounded-lg rounded-br-sm bg-brand px-4 py-2.5 font-sans text-on-brand">
        {message.text}
      </p>
    );
  }

  return (
    <article className="space-y-4">
      <p className="leading-7">
        {message.text}
        {message.loading && (
          <span className="typing ml-2 align-middle" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        )}
      </p>

      {!message.loading && (
        <>
          {message.pantryActions && message.pantryActions.length > 0 && (
            <ChatActionGroup actions={message.pantryActions} />
          )}
          {message.shoppingList && message.shoppingList.length > 0 && (
            <ShoppingSuggestionGroup items={message.shoppingList} />
          )}
          {message.nutritionNotes && message.nutritionNotes.length > 0 && (
            <NutritionNoteGroup notes={message.nutritionNotes} />
          )}
          {message.ready && message.ready.length > 0 && (
            <ChatRecipeGroup label="Make now" recipes={message.ready} onCookRecipe={onCookRecipe} />
          )}
          {message.stretch && message.stretch.length > 0 && (
            <ChatRecipeGroup
              label="Need one or two things"
              recipes={message.stretch}
              onCookRecipe={onCookRecipe}
            />
          )}
        </>
      )}
    </article>
  );
}

const actionVerbs: Record<PantryAction["type"], string> = {
  add: "Added",
  remove: "Removed",
  update: "Updated",
  clear: "Cleared",
};

function ChatActionGroup({ actions }: { actions: PantryAction[] }) {
  return (
    <div>
      <h3 className="label mb-2">Pantry changes</h3>
      <ul className="list">
        {actions.map((action) => (
          <li key={`${action.type}-${action.name}`} className="px-4 py-3">
            <p className="font-semibold">
              {actionVerbs[action.type]} {action.type === "clear" ? "the pantry" : action.name.toLowerCase()}
              {action.quantity ? (
                <span className="font-normal text-ink-muted">
                  {" "}
                  · {action.quantity} {action.unit || ""}
                </span>
              ) : null}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ShoppingSuggestionGroup({ items }: { items: ShoppingSuggestion[] }) {
  return (
    <div>
      <h3 className="label mb-2">Shopping list</h3>
      <ul className="list">
        {items.map((item) => (
          <li key={item.name} className="px-4 py-3">
            <p className="font-semibold">{item.name}</p>
            <p className="font-sans text-sm text-ink-muted">{item.reason}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function NutritionNoteGroup({ notes }: { notes: string[] }) {
  return (
    <div>
      <h3 className="label mb-2">Nutrition notes</h3>
      <ul className="list-disc space-y-1 pl-5 leading-7">
        {notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
    </div>
  );
}

function ChatRecipeGroup({
  label,
  recipes,
  onCookRecipe,
}: {
  label: string;
  recipes: AiRecommendation[];
  onCookRecipe: (recipe: RecipeMatch) => void;
}) {
  return (
    <div>
      <h3 className="label mb-2">{label}</h3>
      <ul className="list">
        {recipes.map((recipe) => {
          const missing = recipe.missing ?? [];

          return (
            <li key={recipe.id} className="flex items-center gap-3 py-3 pl-4 pr-3">
              <div className="min-w-0 flex-1">
                <p className="font-semibold leading-snug">{recipe.name}</p>
                <p className="font-sans text-sm text-ink-muted">
                  {recipe.time}
                  {missing.length > 0 ? ` · needs ${listJoin(missing)}` : " · you have everything"}
                </p>
              </div>
              <button
                className="btn btn-secondary"
                type="button"
                aria-label={`Cook ${recipe.name}`}
                onClick={() => onCookRecipe({ ...recipe, missing })}
              >
                Cook
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function RecipeScreen({
  recipeMatches,
  selectedRecipe,
  onCookRecipe,
  onStopCooking,
}: {
  recipeMatches: RecipeMatch[];
  selectedRecipe: CookingRecipe | null;
  onCookRecipe: (recipe: RecipeMatch) => void;
  onStopCooking: () => void;
}) {
  const sorted = sortRecipes(recipeMatches).filter((recipe) => recipe.id !== selectedRecipe?.id);
  const readyCount = recipeMatches.filter((recipe) => recipe.missing.length === 0).length;
  const shopCount = recipeMatches.length - readyCount;

  return (
    <div className="space-y-8">
      {selectedRecipe ? (
        <CookRecipePanel recipe={selectedRecipe} onClose={onStopCooking} />
      ) : (
        <div>
          <h2 className="text-3xl font-bold leading-tight">Cook from your pantry</h2>
          <p className="mt-1 leading-7 text-ink-muted">
            {readyCount === 0
              ? "Each of these needs a quick shop first."
              : shopCount === 0
                ? `You can make all ${readyCount} with what you have.`
                : `You can make ${readyCount} with what you have. ${shopCount === 1 ? "1 needs" : `${shopCount} need`} a quick shop.`}
          </p>
        </div>
      )}

      <section className="space-y-3">
        {selectedRecipe && <h2 className="text-xl font-bold">Other recipes</h2>}
        {sorted.map((recipe) => (
          <RecipeCard key={recipe.id} recipe={recipe} onCookRecipe={onCookRecipe} />
        ))}
      </section>
    </div>
  );
}

function CookRecipePanel({ recipe, onClose }: { recipe: CookingRecipe; onClose: () => void }) {
  const optional = recipe.optionalMissing ?? [];

  return (
    <article>
      <button className="btn btn-quiet -ml-2" onClick={onClose}>
        <ChevronLeft size={18} />
        All recipes
      </button>
      <h2 className="mt-2 text-3xl font-bold leading-tight">{recipe.name}</h2>
      <p className="mt-2 font-sans text-sm text-ink-muted">
        {recipe.time} · {recipe.style}
      </p>
      <p className="mt-1 leading-7 text-ink-muted">{recipe.highlight}.</p>

      <h3 className="label mt-8">Ingredients</h3>
      <ul className="mt-2 space-y-1.5 leading-7">
        {recipe.ingredients.map((ingredient) => {
          const isMissing = recipe.missing.includes(ingredient);

          return (
            <li key={ingredient} className="flex items-baseline justify-between gap-3">
              <span>{sentenceCase(ingredient)}</span>
              {isMissing && <span className="font-sans text-sm font-semibold text-soon">Buy</span>}
            </li>
          );
        })}
        {optional.map((ingredient) => (
          <li key={ingredient} className="flex items-baseline justify-between gap-3 text-ink-muted">
            <span>{sentenceCase(ingredient)}</span>
            <span className="font-sans text-sm">Optional</span>
          </li>
        ))}
      </ul>

      <h3 className="label mt-8">Before you start</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 leading-7">
        {recipe.prepNotes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>

      <h3 className="label mt-8">Method</h3>
      <ol className="mt-3 space-y-4">
        {recipe.instructions.map((instruction, index) => (
          <li key={instruction} className="flex gap-4">
            <span className="w-5 shrink-0 font-serif text-xl font-bold leading-7 text-brand">
              {index + 1}
            </span>
            <p className="leading-7">{instruction}</p>
          </li>
        ))}
      </ol>
    </article>
  );
}

function RecipeCard({
  recipe,
  onCookRecipe,
}: {
  recipe: RecipeMatch;
  onCookRecipe: (recipe: RecipeMatch) => void;
}) {
  return (
    <button className="card-link" type="button" onClick={() => onCookRecipe(recipe)}>
      <span className="flex items-start justify-between gap-3">
        <span className="text-lg font-bold leading-snug">{recipe.name}</span>
        <ChevronRight className="mt-1 shrink-0 text-ink-muted" size={18} />
      </span>
      <span className="mt-1 block font-sans text-sm text-ink-muted">
        {recipe.time} · {recipe.style}
      </span>
      <span className="mt-3 block text-[0.9375rem] leading-6">
        {recipe.available.length > 0 ? (
          <>You have the {listJoin(recipe.available)}.</>
        ) : (
          <>You have none of these yet.</>
        )}
        {recipe.missing.length > 0 && (
          <span className="text-soon"> Needs {listJoin(recipe.missing)}.</span>
        )}
      </span>
    </button>
  );
}

function sentenceCase(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function formatAmount(item: PantryItem) {
  return item.unit === "count" || item.unit === "item"
    ? `${item.quantity} ${item.quantity === 1 ? "item" : "items"}`
    : `${item.quantity} ${item.unit}`;
}

// The item's initial on its category colour; the product photo when Open Food Facts gave one.
function CategoryMark({ item, large = false }: { item: PantryItem; large?: boolean }) {
  const size = large ? "h-14 w-14 text-2xl" : "h-10 w-10 text-lg";

  if (item.productImageUrl) {
    return (
      <span
        aria-hidden="true"
        className={`${size} shrink-0 rounded-md bg-surface bg-contain bg-center bg-no-repeat ring-1 ring-line`}
        style={{ backgroundImage: `url("${item.productImageUrl}")` }}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${size} grid shrink-0 place-items-center rounded-md font-serif font-bold ${item.color}`}
    >
      {item.name.charAt(0).toUpperCase()}
    </span>
  );
}

function IngredientRow({
  item,
  onQuantityChange,
  onQuantitySet,
}: {
  item: PantryItem;
  onQuantityChange: (id: string, delta: number) => void;
  onQuantitySet: (id: string, quantity: number) => void;
}) {
  const [quantityDraft, setQuantityDraft] = useState({
    itemId: item.id,
    quantity: item.quantity,
    value: String(item.quantity),
  });
  const quantityValue =
    quantityDraft.itemId === item.id && quantityDraft.quantity === item.quantity
      ? quantityDraft.value
      : String(item.quantity);

  function commitQuantityDraft() {
    const trimmedQuantity = quantityValue.trim();
    const quantity = Number(trimmedQuantity);

    if (!trimmedQuantity || !Number.isFinite(quantity)) {
      setQuantityDraft({
        itemId: item.id,
        quantity: item.quantity,
        value: String(item.quantity),
      });
      return;
    }

    onQuantitySet(item.id, quantity);
  }

  function updateQuantityDraft(value: string) {
    setQuantityDraft({
      itemId: item.id,
      quantity: item.quantity,
      value,
    });
  }

  return (
    <li className="flex items-center gap-3 py-2 pl-4 pr-2">
      <CategoryMark item={item} />
      <div className="min-w-0 flex-1">
        <h3 className="line-clamp-2 font-semibold leading-snug">{item.name}</h3>
        <p className="truncate font-sans text-sm text-ink-muted">
          <span className={expiryText(item.expiresIn)}>{expiryLabelLong(item.expiresIn)}</span>
          {" · "}
          {item.location}
        </p>
      </div>
      <div className="flex shrink-0 items-center">
        <button
          aria-label={`One less ${item.name}`}
          className="btn btn-icon text-ink hover:bg-surface-sunk"
          onClick={() => onQuantityChange(item.id, -1)}
        >
          <Minus size={16} />
        </button>
        <label className="flex w-12 flex-col items-center">
          <span className="sr-only">Amount of {item.name}</span>
          <input
            className="qty-input w-full bg-transparent text-center font-sans text-base font-semibold text-ink"
            inputMode="decimal"
            min="0"
            step="any"
            type="number"
            value={quantityValue}
            onBlur={commitQuantityDraft}
            onChange={(event) => updateQuantityDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.currentTarget.blur();
              }

              if (event.key === "Escape") {
                updateQuantityDraft(String(item.quantity));
                event.currentTarget.blur();
              }
            }}
          />
          <span aria-hidden="true" className="max-w-full truncate font-sans text-xs text-ink-muted">
            {item.unit}
          </span>
        </label>
        <button
          aria-label={`One more ${item.name}`}
          className="btn btn-icon text-ink hover:bg-surface-sunk"
          onClick={() => onQuantityChange(item.id, 1)}
        >
          <Plus size={16} />
        </button>
      </div>
    </li>
  );
}

function ExpiryRow({ item }: { item: PantryItem }) {
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <CategoryMark item={item} />
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-semibold">{item.name}</h3>
        <p className="truncate font-sans text-sm text-ink-muted">
          {formatAmount(item)} · {item.location}
        </p>
      </div>
      <ExpiryBadge days={item.expiresIn} />
    </li>
  );
}

// Expiry thresholds from the design system: 0-1 days urgent, 2-5 soon, 6+ fresh.
function expiryTone(days: number) {
  if (days <= 1) return "bg-urgent-soft text-urgent";
  if (days <= 5) return "bg-soon-soft text-soon";
  return "bg-fresh-soft text-fresh";
}

function expiryText(days: number) {
  if (days <= 1) return "font-semibold text-urgent";
  if (days <= 5) return "font-semibold text-soon";
  return "";
}

function expiryLabel(days: number) {
  if (days < 0) return "Expired";
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return `${days} days`;
}

function expiryLabelLong(days: number) {
  if (days < 0) return "Expired";
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days <= 30) return `${days} days left`;
  if (days < 60) return "A month left";
  return "Months left";
}

function ExpiryBadge({ days }: { days: number }) {
  return (
    <span
      className={`shrink-0 rounded-full px-2.5 py-0.5 font-sans text-sm font-semibold ${expiryTone(days)}`}
    >
      {expiryLabel(days)}
    </span>
  );
}
