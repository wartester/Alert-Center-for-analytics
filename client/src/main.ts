import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';
// import {defineCustomElements} from 'web-components/loader';


bootstrapApplication(AppComponent, appConfig)
// .then(()=> defineCustomElements())
.catch((err) =>
  console.error(err),
);
