import type {
  APICosmetic,
  APICosmeticSpec,
  CosmeticKind,
  CosmeticLayer,
  Snowflake,
} from "@mutualzz/types";
import { makeAutoObservable } from "mobx";

const HISTORY_LIMIT = 100;
const HISTORY_COALESCE_MS = 400;

export type CosmeticCreatorPage =
  | "yours"
  | "new"
  | "library"
  | "details"
  | "layers";
export type AddableCosmeticLayerType = Exclude<CosmeticLayer["type"], "image">;
export const ADDABLE_COSMETIC_LAYER_TYPES: AddableCosmeticLayerType[] = [
  "ring",
  "glow",
  "fill",
  "sparkles",
  "orbit",
  "shimmer",
];
export type CreatorCosmeticKind = CosmeticKind;
export const CREATOR_COSMETIC_KINDS: CreatorCosmeticKind[] = [
  "decoration",
  "nameplate",
  "profileEffect",
  "profileFrame",
];

export interface CosmeticDraft {
  id: Snowflake | null;
  kind: CosmeticKind;
  name: string;
  description: string;
  spec: APICosmeticSpec;
}

export const createDefaultLayer = (
  type: AddableCosmeticLayerType,
): CosmeticLayer => {
  if (type === "ring")
    return {
      type: "ring",
      stops: ["#8b5cf6", "#22d3ee"],
      thickness: 0.08,
      animation: null,
    };
  if (type === "fill")
    return { type: "fill", stops: ["#8b5cf6", "#22d3ee"], angle: 90 };
  if (type === "sparkles")
    return {
      type: "sparkles",
      color: "#ffffff",
      count: 10,
      size: 0.08,
      seed: 1,
      animation: { type: "twinkle", durationMs: 2000 },
    };
  if (type === "orbit")
    return {
      type: "orbit",
      color: "#22d3ee",
      count: 3,
      size: 0.08,
      offset: 0.06,
      animation: { type: "rotate", durationMs: 6000 },
    };
  if (type === "shimmer")
    return {
      type: "shimmer",
      color: "#ffffff",
      width: 0.2,
      angle: 20,
      durationMs: 3000,
    };
  return { type: "glow", color: "#8b5cf6", blur: 0.15, animation: null };
};

export const createDefaultSpec = (kind: CosmeticKind): APICosmeticSpec => {
  if (kind === "profileEffect") return { layers: [] };
  return {
    layers: [createDefaultLayer(kind === "nameplate" ? "fill" : "ring")],
  };
};

const createDraft = (kind: CosmeticKind): CosmeticDraft => ({
  id: null,
  kind,
  name: "",
  description: "",
  spec: createDefaultSpec(kind),
});

const draftFromCosmetic = (cosmetic: APICosmetic): CosmeticDraft => ({
  id: cosmetic.id,
  kind: cosmetic.kind,
  name: cosmetic.name,
  description: cosmetic.description ?? "",
  spec: JSON.parse(JSON.stringify(cosmetic.spec)),
});

export class CosmeticCreatorStore {
  values: CosmeticDraft = createDraft("decoration");
  baseline = JSON.stringify(this.values);
  currentPage: CosmeticCreatorPage = "yours";
  panelOpen = true;
  selectedLayerIndex: number | null = 0;
  spaceId: Snowflake | null = null;
  errors: Record<string, string> = {};
  libraryPreview: APICosmetic | null = null;

  private past: CosmeticDraft[] = [];
  private future: CosmeticDraft[] = [];
  private lastChangeAt = 0;

  constructor() {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  get isDirty() {
    return JSON.stringify(this.values) !== this.baseline;
  }

  get nameEmpty() {
    return this.values.name.trim() === "";
  }

  get canUndo() {
    return this.past.length > 0;
  }

  get canRedo() {
    return this.future.length > 0;
  }

  get showingLibraryPreview() {
    return (
      this.panelOpen &&
      this.currentPage === "library" &&
      this.libraryPreview !== null
    );
  }

  get previewSpec() {
    return this.showingLibraryPreview && this.libraryPreview
      ? this.libraryPreview.spec
      : this.values.spec;
  }

  previewLibraryCosmetic(cosmetic: APICosmetic | null) {
    this.libraryPreview = cosmetic;
  }

  setKind(kind: CreatorCosmeticKind) {
    if (this.values.kind === kind) return;
    this.applyLoaded(createDraft(kind));
  }

  get selectedLayer() {
    return this.selectedLayerIndex === null
      ? null
      : (this.values.spec.layers[this.selectedLayerIndex] ?? null);
  }

  setSpaceId(spaceId: Snowflake | null) {
    this.spaceId = spaceId;
  }

  setErrors(errors: Record<string, string>) {
    this.errors = errors;
  }

  togglePage(page: CosmeticCreatorPage) {
    if (this.panelOpen && this.currentPage === page) {
      this.panelOpen = false;
      return;
    }
    this.currentPage = page;
    this.panelOpen = true;
  }

  closePanel() {
    this.panelOpen = false;
  }

  setValues(changes: Partial<Omit<CosmeticDraft, "id" | "kind">>) {
    this.recordHistory();
    this.values = { ...this.values, ...changes };
    this.errors = {};
  }

  setCardRadius(cardRadius: number | null) {
    this.setValues({ spec: { ...this.values.spec, cardRadius } });
  }

  setShowOnProfilePage(showOnProfilePage: boolean) {
    this.setValues({
      spec: {
        ...this.values.spec,
        showOnProfilePage: showOnProfilePage || null,
      },
    });
  }

  private setLayers(layers: CosmeticLayer[]) {
    this.setValues({ spec: { ...this.values.spec, layers } });
  }

  addLayer(type: AddableCosmeticLayerType) {
    this.setLayers([...this.values.spec.layers, createDefaultLayer(type)]);
    this.selectedLayerIndex = this.values.spec.layers.length - 1;
  }

  addImageLayer(assetId: Snowflake) {
    this.setLayers([...this.values.spec.layers, { type: "image", assetId }]);
    this.selectedLayerIndex = this.values.spec.layers.length - 1;
  }

  updateLayer(index: number, layer: CosmeticLayer) {
    this.setLayers(
      this.values.spec.layers.map((current, layerIndex) =>
        layerIndex === index ? layer : current,
      ),
    );
  }

  removeLayer(index: number) {
    const layers = this.values.spec.layers.filter(
      (_, layerIndex) => layerIndex !== index,
    );
    this.setLayers(layers);
    this.selectedLayerIndex = layers.length
      ? Math.min(index, layers.length - 1)
      : null;
  }

  moveLayer(index: number, direction: -1 | 1) {
    const target = index + direction;
    const layers = [...this.values.spec.layers];
    if (target < 0 || target >= layers.length) return;

    [layers[index], layers[target]] = [layers[target], layers[index]];
    this.setLayers(layers);
    this.selectedLayerIndex = target;
  }

  reorderLayer(fromIndex: number, toIndex: number) {
    const layers = [...this.values.spec.layers];
    if (fromIndex === toIndex || !layers[fromIndex] || !layers[toIndex]) return;

    const selected = this.selectedLayer;
    const [movedLayer] = layers.splice(fromIndex, 1);
    layers.splice(toIndex, 0, movedLayer);
    this.setLayers(layers);
    this.selectedLayerIndex = selected ? layers.indexOf(selected) : null;
  }

  selectLayer(index: number | null) {
    this.selectedLayerIndex = index;
  }

  startNew(
    kind: CosmeticKind = "decoration",
    template?: { name: string; spec: APICosmeticSpec },
  ) {
    const draft = createDraft(kind);
    if (template) {
      draft.name = template.name;
      draft.spec = JSON.parse(JSON.stringify(template.spec));
    }
    this.applyLoaded(draft);
    this.baseline = JSON.stringify(createDraft(kind));
    this.currentPage = "details";
    this.panelOpen = true;
  }

  load(cosmetic: APICosmetic) {
    this.applyLoaded(draftFromCosmetic(cosmetic));
  }

  markSaved(cosmetic: APICosmetic) {
    this.values = { ...this.values, id: cosmetic.id };
    this.baseline = JSON.stringify(this.values);
  }

  resetToBaseline() {
    this.recordHistory();
    this.values = JSON.parse(this.baseline);
    this.errors = {};
  }

  undo() {
    const previousValues = this.past.at(-1);
    if (!previousValues) return;
    this.past = this.past.slice(0, -1);
    this.future = [this.values, ...this.future];
    this.restoreValues(previousValues);
  }

  redo() {
    const [nextValues, ...remainingFuture] = this.future;
    if (!nextValues) return;
    this.future = remainingFuture;
    this.past = [...this.past, this.values];
    this.restoreValues(nextValues);
  }

  private applyLoaded(draft: CosmeticDraft) {
    this.libraryPreview = null;
    this.values = draft;
    this.baseline = JSON.stringify(draft);
    this.selectedLayerIndex = draft.spec.layers.length ? 0 : null;
    this.errors = {};
    this.past = [];
    this.future = [];
    this.lastChangeAt = 0;
  }

  private restoreValues(restoredValues: CosmeticDraft) {
    this.values = restoredValues;
    this.lastChangeAt = 0;
    this.errors = {};
    const layerCount = restoredValues.spec.layers.length;
    if (
      this.selectedLayerIndex !== null &&
      this.selectedLayerIndex >= layerCount
    )
      this.selectedLayerIndex = layerCount ? layerCount - 1 : null;
  }

  private recordHistory() {
    const now = Date.now();
    if (now - this.lastChangeAt >= HISTORY_COALESCE_MS)
      this.past = [...this.past, this.values].slice(-HISTORY_LIMIT);
    this.future = [];
    this.lastChangeAt = now;
  }
}
