import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { appConfig } from './app/app.config';
import { App } from './app/app';

bootstrapApplication(App, {
  providers: [
    provideRouter([]),
    provideHttpClient(),
    ...appConfig.providers ?? []
  ]
}).catch(err => console.error(err));
