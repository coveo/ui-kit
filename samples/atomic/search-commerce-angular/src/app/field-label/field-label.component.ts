import {Component, Input} from '@angular/core';

@Component({
  standalone: false,
  selector: 'app-field-label',
  templateUrl: './field-label.component.html',
})
export class FieldLabelComponent {
  // Bound as an attribute: this component renders inside an Atomic result template, and Atomic
  // clones the rendered markup, which keeps attributes but not properties.
  @Input() label = '';
}
