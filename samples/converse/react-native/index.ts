// The polyfills must run before `@coveo/converse` is imported anywhere.
import './src/polyfills';
import {registerRootComponent} from 'expo';
import {App} from './src/App';

registerRootComponent(App);
