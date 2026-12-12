import {LightningElement, api} from 'lwc';

export default class FacetWithCaptions extends LightningElement {
  @api engineId;
  @api field;
  @api facetId;
  @api label;
  @api noSearch = false;
  @api captions = [];
}
