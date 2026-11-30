// Related-documents prototype: answers with a ProductResearchCard or a ComparisonTable whose products
// carry a chosen number of synthetic related documents, each with a proposed `metadata` map of
// customer-chosen field values. The prompts are `perf research <documents>` and
// `perf compare <products> x <documents>`. The turn keeps only the events that build the surface,
// with no artificial delay, so the measurements isolate the related-document payload and render.
import {
  RENDERER_ROOT_ID,
  bindStateFields,
  buildConversationResponse,
  buildValidatedSurface,
  statePath,
  type A2uiComponentNode,
} from './shared.js';
import {
  ActivitySnapshot,
  UpdateDataModelActivity,
  textMessage,
  type ConverseEvent,
} from '../events.js';

export const MAX_PERF_DOCUMENTS = 500;
export const MAX_PERF_PRODUCTS = 6;

export interface SyntheticRelatedDocument {
  title: string;
  clickUri: string;
  filetype: string;
  size: number;
  metadata: Record<string, string | string[]>;
}

// Weighted like a real equipment catalog: a few types hold most documents, and some documents
// have no type, so a grouped list needs an "Other" group.
const DOCUMENT_TYPES: ReadonlyArray<readonly [string | undefined, number]> = [
  ['Installation guide', 14],
  ['User manual', 12],
  ['Specification sheet', 12],
  ['Troubleshooting article', 16],
  ['Service bulletin', 10],
  ['Parts catalog', 8],
  ['Safety data sheet', 7],
  ['Wiring diagram', 6],
  ['Warranty', 3],
  ['Training video', 4],
  [undefined, 8],
];

const LANGUAGES: ReadonlyArray<readonly [string, number]> = [
  ['en', 60],
  ['fr', 15],
  ['de', 15],
  ['es', 10],
];

const FILETYPES: Record<string, string> = {
  'Installation guide': 'pdf',
  'User manual': 'pdf',
  'Specification sheet': 'pdf',
  'Troubleshooting article': 'html',
  'Service bulletin': 'pdf',
  'Parts catalog': 'xlsx',
  'Safety data sheet': 'pdf',
  'Wiring diagram': 'pdf',
  Warranty: 'html',
  'Training video': 'youtube',
};

// A small deterministic generator, so every run and every test sees the same documents.
function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

function pickWeighted<T>(random: () => number, entries: ReadonlyArray<readonly [T, number]>): T {
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
  let threshold = random() * total;
  for (const [value, weight] of entries) {
    threshold -= weight;
    if (threshold < 0) {
      return value;
    }
  }
  return entries[entries.length - 1][0];
}

function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * The related documents of one synthetic robot arm, in ranking order. `productIndex` varies the
 * models and the seed, so compared products don't list the same documents.
 */
export function buildSyntheticRelatedDocuments(
  count: number,
  productIndex = 0
): SyntheticRelatedDocument[] {
  const random = seededRandom(6675 + productIndex * 7919);
  const family = `RX-${100 + productIndex * 20}`;
  const models = [family, `${family}L`, `${family}S`, `${family}HD`];
  return Array.from({length: count}, (_, index) => {
    const documentType = pickWeighted(random, DOCUMENT_TYPES);
    const language = pickWeighted(random, LANGUAGES);
    const modelCount = 1 + Math.floor(random() * 3);
    const equipmentModels = models.slice(0, modelCount);
    const revision = 1 + Math.floor(random() * 9);
    const label = documentType ?? 'Technical note';
    const title = `${models[0]} ${label} - rev. ${revision}${language === 'en' ? '' : ` (${language.toUpperCase()})`}`;
    const filetype = documentType ? FILETYPES[documentType] : 'html';
    const metadata: Record<string, string | string[]> = {
      equipment_model: equipmentModels,
      language,
    };
    if (documentType) {
      metadata.document_type = documentType;
    }
    return {
      title,
      clickUri: `https://docs.example.com/robotics/${slug(family)}/${language}/${slug(label)}-${index + 1}-rev-${revision}.${filetype === 'youtube' ? 'html' : filetype}`,
      filetype,
      size: 4_000 + Math.floor(random() * 8_000_000),
      metadata,
    };
  });
}

function syntheticProduct(productIndex: number) {
  const family = `RX-${100 + productIndex * 20}`;
  return {
    productId: `synthetic-robot-arm-${productIndex + 1}`,
    name: `${family} Collaborative Robot Arm`,
    price: 24_999 + productIndex * 5_000,
    rating: 4.1 + productIndex * 0.2,
  };
}

const RESEARCH_SURFACE_ID = 'perf-product-research-surface';
const COMPARISON_SURFACE_ID = 'perf-comparison-surface';

function surfaceActivity(
  messageId: string,
  surfaceId: string,
  node: A2uiComponentNode
): ConverseEvent {
  return ActivitySnapshot({
    messageId,
    activityType: 'a2ui-surface',
    replace: true,
    content: {
      messages: [
        {
          version: 'v1.0',
          createSurface: buildValidatedSurface({
            templateName: 'Perf_Related_Documents_Template',
            surfaceId,
            nodes: [node],
          }),
        },
      ],
    },
  });
}

export function buildPerfResearchEvents(documentCount: number): ConverseEvent[] {
  const {productId, name, price, rating} = syntheticProduct(0);
  const state = {
    product: {
      permanentid: productId,
      ec_name: name,
      ec_brand: 'Synthetic Robotics',
      ec_price: price,
      ec_rating: rating,
      ec_in_stock: true,
      clickUri: `https://example.com/products/${productId}`,
      additionalFields: {},
    },
    summary: `The ${name} is a synthetic product for the related-documents prototype. It lists ${documentCount} related documents.`,
    bullets: ['Six axes, 10 kg payload.', 'Certified for collaborative work cells.'],
    relatedDocuments: buildSyntheticRelatedDocuments(documentCount),
  };
  return buildConversationResponse({
    runId: `perf-research-${documentCount}`,
    includeInitialStateSnapshot: false,
    includeFinalStateSnapshot: false,
    middleEvents: [
      ...textMessage('msg-perf-research', `Research card with ${documentCount} related documents.`),
      surfaceActivity('activity-perf-research', RESEARCH_SURFACE_ID, {
        id: RENDERER_ROOT_ID,
        component: 'ProductResearchCard',
        ...bindStateFields(RENDERER_ROOT_ID, ['product', 'summary', 'bullets', 'relatedDocuments']),
      }),
      UpdateDataModelActivity({
        messageId: 'activity-perf-research-state',
        ops: [{surfaceId: RESEARCH_SURFACE_ID, path: statePath(RENDERER_ROOT_ID), value: state}],
      }),
    ],
  });
}

export function buildPerfComparisonEvents(
  productCount: number,
  documentCount: number
): ConverseEvent[] {
  const products = Array.from({length: productCount}, (_, productIndex) => {
    const {productId, name, price, rating} = syntheticProduct(productIndex);
    return {
      productId,
      name,
      price,
      rating,
      values: {payload: `${10 - productIndex} kg`, reach: `${1300 + productIndex * 100} mm`},
      relatedDocuments: buildSyntheticRelatedDocuments(documentCount, productIndex),
    };
  });
  const state = {
    heading: `${productCount} robot arms, ${documentCount} related documents each`,
    summary: 'Synthetic comparison for the related-documents prototype.',
    products,
    attributes: [
      {key: 'payload', label: 'Payload'},
      {key: 'reach', label: 'Reach'},
    ],
  };
  return buildConversationResponse({
    runId: `perf-compare-${productCount}x${documentCount}`,
    includeInitialStateSnapshot: false,
    includeFinalStateSnapshot: false,
    middleEvents: [
      ...textMessage(
        'msg-perf-comparison',
        `Comparison of ${productCount} products with ${documentCount} related documents each.`
      ),
      surfaceActivity('activity-perf-comparison', COMPARISON_SURFACE_ID, {
        id: RENDERER_ROOT_ID,
        component: 'ComparisonTable',
        ...bindStateFields(RENDERER_ROOT_ID, ['heading', 'summary', 'products', 'attributes']),
      }),
      UpdateDataModelActivity({
        messageId: 'activity-perf-comparison-state',
        ops: [{surfaceId: COMPARISON_SURFACE_ID, path: statePath(RENDERER_ROOT_ID), value: state}],
      }),
    ],
  });
}

const RESEARCH_PROMPT = /^perf research (\d+)$/;
const COMPARE_PROMPT = /^perf compare (\d+) ?x ?(\d+)$/;

/** The events of a `perf research …` or `perf compare …` prompt, or `undefined` for any other. */
export function matchPerfPrompt(normalizedPrompt: string): ConverseEvent[] | undefined {
  const research = RESEARCH_PROMPT.exec(normalizedPrompt);
  if (research) {
    return buildPerfResearchEvents(Math.min(Number(research[1]), MAX_PERF_DOCUMENTS));
  }
  const compare = COMPARE_PROMPT.exec(normalizedPrompt);
  if (compare) {
    return buildPerfComparisonEvents(
      Math.max(1, Math.min(Number(compare[1]), MAX_PERF_PRODUCTS)),
      Math.min(Number(compare[2]), MAX_PERF_DOCUMENTS)
    );
  }
  return undefined;
}
