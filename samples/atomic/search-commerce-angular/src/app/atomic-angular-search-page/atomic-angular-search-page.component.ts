import {type AfterViewInit, Component, ViewChild} from '@angular/core';
import type {AtomicSearchInterface} from '@coveo/atomic-angular';
import {fetchSampleCredentials} from '../sample-credentials';

@Component({
  standalone: false,
  selector: 'app-atomic-angular-search-page',
  templateUrl: './atomic-angular-search-page.component.html',
  styleUrls: ['./atomic-angular-search-page.component.css'],
})
export class AtomicAngularSearchPageComponent implements AfterViewInit {
  @ViewChild('searchInterface2')
  searchInterface!: AtomicSearchInterface;

  async ngAfterViewInit(): Promise<void> {
    const credentials = await fetchSampleCredentials();
    this.searchInterface
      ?.initialize({
        ...credentials,
        analytics: {
          analyticsMode: 'legacy',
        },
      })
      .then(() => {
        this.searchInterface.executeFirstSearch();
      });
  }
}
