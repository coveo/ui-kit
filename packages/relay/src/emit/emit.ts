import type {Environment} from '../environment/environment.js';
import type {ListenerManager} from '../listener/listener.js';
import type {RelayEvent} from '../event/relay-event.js';
import type {RelayConfig} from '../relay.js';

export interface EmitParams {
  config: RelayConfig;
  environment: Environment;
  event: RelayEvent;
  listenerManager: ListenerManager;
}

export async function emit({
  config,
  environment,
  event,
  listenerManager,
}: EmitParams): Promise<void> {
  const {url, token, mode} = config;
  const isEnabled = mode !== 'disabled';

  if (isEnabled) {
    listenerManager.call(event);
    return environment.send(url, token, event);
  }
}
