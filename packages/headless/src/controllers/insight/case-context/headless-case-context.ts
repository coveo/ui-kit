import type {InsightEngine} from '../../../app/insight-engine/insight-engine.js';
import {
  setCaseContext,
  setCaseId,
  setCaseNumber,
} from '../../../features/case-context/case-context-actions.js';
import {caseContextReducer as insightCaseContext} from '../../../features/case-context/case-context-slice.js';
import {caseSubjectContextKey} from '../../../features/case-context/case-context-state.js';
import type {InsightCaseContextSection} from '../../../state/state-sections.js';
import {loadReducerError} from '../../../utils/errors.js';
import {buildController, type Controller} from '../../controller/headless-controller.js';

/**
 * The state of the `CaseContext` controller.
 *
 * @group Controllers
 * @category CaseContext
 */
export interface CaseContextControllerState {
  /**
   * The unique identifier of the case.
   */
  caseId: string;
  /**
   * The number of the case.
   */
  caseNumber: string;
  /**
   * The subject of the case, stored under the `Case_Subject` key of the case context.
   */
  caseSubject: string;
  /**
   * The case context, as key-value pairs.
   */
  caseContext: Record<string, string>;
}

/**
 * The `CaseContext` controller sets the case for which an insight panel is used.
 * The case context is sent with the insight requests, and the case is sent with the analytics events.
 *
 * @example
 *
 * ```ts
 * const caseContext = buildCaseContext(engine);
 *
 * caseContext.setCaseId('5004W00001XyZabQAF');
 * caseContext.setCaseNumber('00001234');
 * caseContext.setCaseContext({Case_Description: 'The blender does not start.'});
 * caseContext.setCaseSubject('Broken blender');
 * ```
 *
 * @group Controllers
 * @category CaseContext
 */
export interface CaseContext extends Controller {
  /**
   * Sets the unique identifier of the case.
   *
   * @param caseId - The unique identifier of the case.
   */
  setCaseId(caseId: string): void;

  /**
   * Sets the number of the case.
   *
   * @param caseNumber - The number of the case.
   */
  setCaseNumber(caseNumber: string): void;

  /**
   * Sets the subject of the case, under the `Case_Subject` key of the case context. The other keys are kept.
   *
   * @param caseSubject - The subject of the case.
   */
  setCaseSubject(caseSubject: string): void;

  /**
   * Sets the case context. This replaces the whole case context, including the subject of the case.
   *
   * @param caseContext - The case context, as key-value pairs.
   */
  setCaseContext(caseContext: Record<string, string>): void;

  /**
   * The state of the `CaseContext` controller.
   */
  state: CaseContextControllerState;
}

/**
 * Creates a `CaseContext` controller instance.
 *
 * @param engine - The insight engine.
 * @returns A `CaseContext` controller instance.
 *
 * @group Controllers
 * @category CaseContext
 */
export function buildCaseContext(engine: InsightEngine): CaseContext {
  if (!loadCaseContextReducers(engine)) {
    throw loadReducerError;
  }

  const controller = buildController(engine);
  const {dispatch} = engine;
  const getState = () => engine.state.insightCaseContext;

  return {
    ...controller,

    get state() {
      const {caseId, caseNumber, caseContext} = getState();
      return {
        caseId,
        caseNumber,
        caseSubject: caseContext[caseSubjectContextKey] ?? '',
        caseContext,
      };
    },

    setCaseId(caseId: string) {
      dispatch(setCaseId(caseId));
    },

    setCaseNumber(caseNumber: string) {
      dispatch(setCaseNumber(caseNumber));
    },

    setCaseSubject(caseSubject: string) {
      dispatch(setCaseContext({...getState().caseContext, [caseSubjectContextKey]: caseSubject}));
    },

    setCaseContext(caseContext: Record<string, string>) {
      dispatch(setCaseContext(caseContext));
    },
  };
}

function loadCaseContextReducers(
  engine: InsightEngine
): engine is InsightEngine<InsightCaseContextSection> {
  engine.addReducers({insightCaseContext});
  return true;
}
