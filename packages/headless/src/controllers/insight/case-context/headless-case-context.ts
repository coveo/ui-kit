import type {InsightEngine} from '../../../app/insight-engine/insight-engine.js';
import {
  setCaseContext,
  setCaseId,
  setCaseNumber,
} from '../../../features/case-context/case-context-actions.js';
import {caseContextReducer as insightCaseContext} from '../../../features/case-context/case-context-slice.js';
import {reservedCaseContextKeys} from '../../../features/case-context/case-context-state.js';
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
   * The case context sent with the insight requests, as key-value pairs. It includes the reserved `Case_ID`,
   * `Case_Number` and `Case_Subject` keys.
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
   * Sets the unique identifier of the case, also under the `Case_ID` key of the case context.
   *
   * @param caseId - The unique identifier of the case.
   */
  setCaseId(caseId: string): void;

  /**
   * Sets the number of the case, also under the `Case_Number` key of the case context.
   *
   * @param caseNumber - The number of the case.
   */
  setCaseNumber(caseNumber: string): void;

  /**
   * Sets the subject of the case, under the `Case_Subject` key of the case context.
   *
   * @param caseSubject - The subject of the case.
   */
  setCaseSubject(caseSubject: string): void;

  /**
   * Sets the other values of the case context, such as `Case_Description`. This replaces the values set by a previous
   * call, and keeps the id, number and subject of the case.
   *
   * @param caseContext - The case context, as key-value pairs. It throws when a key is `Case_ID`, `Case_Number` or
   * `Case_Subject`: use `setCaseId`, `setCaseNumber` or `setCaseSubject` instead.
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

  const setReservedValue = (key: string, value: string) => {
    const {[key]: _previousValue, ...otherValues} = getState().caseContext;
    // An empty value would still be used by the insight requests, for example to filter out the current case.
    dispatch(setCaseContext(value === '' ? otherValues : {...otherValues, [key]: value}));
  };

  const getReservedValues = () =>
    Object.fromEntries(
      Object.entries(getState().caseContext).filter(([key]) => isReservedKey(key))
    );

  return {
    ...controller,

    get state() {
      const {caseId, caseNumber, caseContext} = getState();
      return {
        caseId,
        caseNumber,
        caseSubject: caseContext[reservedCaseContextKeys.caseSubject] ?? '',
        caseContext,
      };
    },

    setCaseId(caseId: string) {
      dispatch(setCaseId(caseId));
      setReservedValue(reservedCaseContextKeys.caseId, caseId);
    },

    setCaseNumber(caseNumber: string) {
      dispatch(setCaseNumber(caseNumber));
      setReservedValue(reservedCaseContextKeys.caseNumber, caseNumber);
    },

    setCaseSubject(caseSubject: string) {
      setReservedValue(reservedCaseContextKeys.caseSubject, caseSubject);
    },

    setCaseContext(caseContext: Record<string, string>) {
      assertNoReservedKey(caseContext);
      dispatch(setCaseContext({...caseContext, ...getReservedValues()}));
    },
  };
}

const reservedKeySetters: Record<string, string> = {
  [reservedCaseContextKeys.caseId]: 'setCaseId',
  [reservedCaseContextKeys.caseNumber]: 'setCaseNumber',
  [reservedCaseContextKeys.caseSubject]: 'setCaseSubject',
};

function isReservedKey(key: string) {
  return Object.hasOwn(reservedKeySetters, key);
}

function assertNoReservedKey(caseContext: Record<string, string>) {
  const reservedKey = Object.keys(caseContext).find(isReservedKey);
  if (reservedKey) {
    throw new Error(
      `The case context key "${reservedKey}" is reserved. Use "${reservedKeySetters[reservedKey]}" to set it.`
    );
  }
}

function loadCaseContextReducers(
  engine: InsightEngine
): engine is InsightEngine<InsightCaseContextSection> {
  engine.addReducers({insightCaseContext});
  return true;
}
