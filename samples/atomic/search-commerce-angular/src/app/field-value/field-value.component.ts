import {Component, Input} from '@angular/core';

@Component({
  standalone: false,
  selector: 'app-field-value',
  templateUrl: './field-value.component.html',
})
export class FieldValueComponent {
  // Bound as an attribute: this component renders inside an Atomic result template, and Atomic
  // clones the rendered markup, which keeps attributes but not properties.
  @Input() field = '';
}
