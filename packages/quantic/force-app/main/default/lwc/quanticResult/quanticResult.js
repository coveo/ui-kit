import {getResultFromHeadlessState} from 'c/quanticHeadlessLoader';
import {TimeSpan} from 'c/quanticUtils';
import {LightningElement, api, track} from 'lwc';
// @ts-ignore
import defaultTemplate from './quanticResult.html';

/** @typedef {import("coveo").Result} Result */
/** @typedef {import("coveo").ResultTemplatesManager} ResultTemplatesManager */
/** @typedef {import("coveo").FoldedCollection} FoldedCollection */
/** @typedef {import("coveo").FoldedResultList} FoldedResultList */

/**
 * The `QuanticResult` component is used internally by the `QuanticResultList` component.
 * @category Search
 * @category Insight Panel
 * @example
 * <c-quantic-result engine-id={engineId} result={result} result-templates-manager={resultTemplatesManager}></c-quantic-result>
 */
export default class QuanticResult extends LightningElement {
  /**
   * The ID of the engine instance the component registers to.
   * @api
   * @type {string}
   */
  @api engineId;
  /**
   * The unique ID of the result. When set, the result is read from the Headless state
   * instead of being received as a property, so no result object crosses component boundaries.
   * @api
   * @type {string}
   */
  @api resultId;
  /**
   * The result, when the parent passes the object instead of its ID.
   * @api
   * @type {Result}
   */
  @api
  get result() {
    if (this.resultId) {
      return getResultFromHeadlessState(this.engineId, this.resultId);
    }
    return this._result;
  }
  set result(result) {
    this._result = result;
  }
  _result;

  /**
   * What to pass as `result` to child components: nothing when they can read it by ID.
   */
  get resultForChildren() {
    return this.resultId ? undefined : this._result;
  }
  /**
   * The template manager from which to get registered custom templates.
   * @api
   * @type {ResultTemplatesManager}
   */
  @api resultTemplatesManager;
  /**
   * The folded result list controller responsible for executing the actions of the folded collection.
   * @api
   * @type {FoldedResultList}
   */
  @api foldedResultListController;
  /**
   * The folded collection containing the result and its children.
   * @api
   * @type {FoldedCollection}
   */
  @api collection;
  /**
   * The id of the template that should be used to display the result.
   * @api
   * @type {string}
   */
  @api templateId;
  /**
   * @type {string}
   */
  @api openPreviewId;

  @track resultHasPreview = true;

  /** @type {boolean} */
  isHovered = false;
  /** @type {boolean} */
  quickviewIsOpen = false;

  connectedCallback() {
    this.template.addEventListener('quantic__haspreview', this.onHasPreview);
    this.template.host.addEventListener('mouseenter', this.setHoverState);
    this.template.host.addEventListener('mouseleave', this.removeHoverState);
    this.template.addEventListener(
      'quantic__resultpreviewtoggle',
      this.handlePreviewToggle
    );
  }

  disconnectedCallback() {
    this.template.removeEventListener('quantic__haspreview', this.onHasPreview);
    this.template.host.removeEventListener('mouseenter', this.setHoverState);
    this.template.host.removeEventListener('mouseleave', this.removeHoverState);
    this.template.removeEventListener(
      'quantic__resultpreviewtoggle',
      this.handlePreviewToggle
    );
  }

  get videoThumbnail() {
    return `http://img.youtube.com/vi/${this.result.raw.ytvideoid}/mqdefault.jpg`;
  }

  get videoSourceId() {
    return `https://www.youtube.com/embed/${this.result.raw.ytvideoid}?autoplay=0`;
  }

  get videoTimeSpan() {
    return new TimeSpan(
      Number(this.result.raw.ytvideoduration),
      false
    ).getYoutubeFormatTimestamp();
  }

  onHasPreview = (evt) => {
    this.resultHasPreview = evt.detail.hasPreview;
    evt.stopPropagation();
  };

  render() {
    const result = {
      ...this.result,
      raw: {...this.result.raw, quantic__templateId: this.templateId},
    };
    const template = this?.resultTemplatesManager?.selectTemplate(result);
    if (template) {
      return template;
    }
    return defaultTemplate;
  }

  get resultPreviewShouldNotBeAccessible() {
    return !!this.openPreviewId && this.result.uniqueId !== this.openPreviewId;
  }

  get isAnyPreviewOpen() {
    return !!this.openPreviewId;
  }

  setHoverState = () => {
    this.isHovered = true;
  };

  removeHoverState = () => {
    if (!this.quickviewIsOpen) {
      this.isHovered = false;
    }
  };

  handlePreviewToggle = (event) => {
    this.quickviewIsOpen = event.detail.isOpen;
    this.removeHoverState();
  };
}
