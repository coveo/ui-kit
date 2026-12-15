import {
  buildInsightEngine,
  getSampleInsightEngineConfiguration,
  type InsightEngine,
} from '../../../app/insight-engine/insight-engine.js';
import {InsightAPIClient} from '../../../api/service/insight/insight-api-client.js';
import {caseContextReducer as insightCaseContext} from '../../../features/case-context/case-context-slice.js';
import {buildMockInsightEngine} from '../../../test/mock-engine-v2.js';
import {buildMockInsightState} from '../../../test/mock-insight-state.js';
import {buildCaseContext, type CaseContext} from './headless-case-context.js';

describe('case context', () => {
  let engine: InsightEngine;
  let controller: CaseContext;

  beforeEach(() => {
    vi.spyOn(InsightAPIClient.prototype, 'getInterface').mockResolvedValue({
      success: {searchHub: 'some-hub', contextFields: {}},
    });
    engine = buildInsightEngine({
      configuration: getSampleInsightEngineConfiguration(),
      loggerOptions: {level: 'silent'},
    });
    controller = buildCaseContext(engine);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('adds the correct reducers to the engine', () => {
    const mockedEngine = buildMockInsightEngine(buildMockInsightState());

    buildCaseContext(mockedEngine);

    expect(mockedEngine.addReducers).toHaveBeenCalledWith({insightCaseContext});
  });

  it('exposes an empty case as its initial state', () => {
    expect(controller.state).toEqual({
      caseId: '',
      caseNumber: '',
      caseSubject: '',
      caseContext: {},
    });
  });

  it('#setCaseId sets the case id, also in the case context', () => {
    controller.setCaseId('some-id');

    expect(controller.state.caseId).toBe('some-id');
    expect(controller.state.caseContext).toEqual({Case_ID: 'some-id'});
  });

  it('#setCaseNumber sets the case number, also in the case context', () => {
    controller.setCaseNumber('1234');

    expect(controller.state.caseNumber).toBe('1234');
    expect(controller.state.caseContext).toEqual({Case_Number: '1234'});
  });

  it('#setCaseSubject sets the subject in the case context', () => {
    controller.setCaseSubject('some subject');

    expect(controller.state.caseSubject).toBe('some subject');
    expect(controller.state.caseContext).toEqual({Case_Subject: 'some subject'});
  });

  it('keeps the other values when one value changes', () => {
    controller.setCaseContext({Case_Description: 'some description'});
    controller.setCaseId('some-id');
    controller.setCaseNumber('1234');
    controller.setCaseSubject('some subject');

    controller.setCaseId('another-id');

    expect(controller.state.caseContext).toEqual({
      Case_ID: 'another-id',
      Case_Number: '1234',
      Case_Subject: 'some subject',
      Case_Description: 'some description',
    });
  });

  it('removes a value from the case context when it is set to an empty string', () => {
    controller.setCaseId('some-id');
    controller.setCaseSubject('some subject');

    controller.setCaseId('');
    controller.setCaseSubject('');

    expect(controller.state).toEqual({
      caseId: '',
      caseNumber: '',
      caseSubject: '',
      caseContext: {},
    });
  });

  it('#setCaseContext replaces the other values and keeps the id, number and subject', () => {
    controller.setCaseId('some-id');
    controller.setCaseNumber('1234');
    controller.setCaseSubject('some subject');
    controller.setCaseContext({Case_Description: 'some description'});

    controller.setCaseContext({Case_Priority: 'high'});

    expect(controller.state.caseContext).toEqual({
      Case_ID: 'some-id',
      Case_Number: '1234',
      Case_Subject: 'some subject',
      Case_Priority: 'high',
    });
  });

  it.each([
    {key: 'Case_ID', method: 'setCaseId'},
    {key: 'Case_Number', method: 'setCaseNumber'},
    {key: 'Case_Subject', method: 'setCaseSubject'},
  ])('#setCaseContext throws when the context has the reserved key $key', ({key, method}) => {
    expect(() => controller.setCaseContext({[key]: 'some value'})).toThrow(
      `The case context key "${key}" is reserved. Use "${method}" to set it.`
    );
    expect(controller.state.caseContext).toEqual({});
  });

  it('calls the subscribed listener when the case changes', () => {
    const listener = vi.fn();
    controller.subscribe(listener);
    listener.mockClear();

    controller.setCaseSubject('some subject');

    expect(listener).toHaveBeenCalledTimes(1);
  });
});
