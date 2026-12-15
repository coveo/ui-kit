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

  it('#setCaseId sets the case id', () => {
    controller.setCaseId('some-id');

    expect(controller.state.caseId).toBe('some-id');
  });

  it('#setCaseNumber sets the case number', () => {
    controller.setCaseNumber('1234');

    expect(controller.state.caseNumber).toBe('1234');
  });

  it('#setCaseSubject sets the subject and keeps the other keys of the case context', () => {
    controller.setCaseContext({Case_Description: 'some description'});

    controller.setCaseSubject('some subject');

    expect(controller.state.caseSubject).toBe('some subject');
    expect(controller.state.caseContext).toEqual({
      Case_Description: 'some description',
      Case_Subject: 'some subject',
    });
  });

  it('#setCaseContext replaces the case context, including the subject', () => {
    controller.setCaseSubject('some subject');

    controller.setCaseContext({Case_Description: 'some description'});

    expect(controller.state.caseSubject).toBe('');
    expect(controller.state.caseContext).toEqual({Case_Description: 'some description'});
  });

  it('calls the subscribed listener when the case changes', () => {
    const listener = vi.fn();
    controller.subscribe(listener);
    listener.mockClear();

    controller.setCaseSubject('some subject');

    expect(listener).toHaveBeenCalledTimes(1);
  });
});
