import { requireNativeModule } from 'expo';

export type DriveAuthErrorCode =
  | 'ERR_NEEDS_SIGN_IN'
  | 'ERR_CANCELED'
  | 'ERR_OFFLINE'
  | 'ERR_NOT_SET_UP'
  | 'ERR_GOOGLE';

interface DriveAuthModule {
  getToken(interactive: boolean): Promise<string>;
  clearToken(token: string): Promise<void>;
}

export default requireNativeModule<DriveAuthModule>('DriveAuth');
