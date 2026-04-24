import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { finalize } from 'rxjs/operators';
import { LoaderService } from '../services/loading.service';

export const LoaderInterceptor: HttpInterceptorFn = (req, next) => {
  const loaderService = inject(LoaderService);

  const useLocalLoader = req.headers.get('X-Use-Local-Loader') === 'true';

  // Create new request without custom headers to avoid CORS issues
  let modifiedReq = req;
  if (useLocalLoader) {
    modifiedReq = req.clone({
      headers: req.headers.delete('X-Use-Local-Loader')
    });
  }

  // Check if this request should use local loader
  const loaderConfig = getLoaderConfig(modifiedReq, useLocalLoader);

  if (loaderConfig.showGlobal) {
    loaderService.show(false); // Global loader
  } else if (loaderConfig.showLocal) {
    loaderService.show(true); // Local loader
  }

  return next(modifiedReq).pipe(
    finalize(() => {
      if (loaderConfig.showGlobal) {
        loaderService.hide(false); // Hide global loader
      } else if (loaderConfig.showLocal) {
        loaderService.hide(true); // Hide local loader
      }
    }),
  );
};

interface LoaderConfig {
  showGlobal: boolean;
  showLocal: boolean;
}

function getLoaderConfig(req: any, useLocalLoader: boolean): LoaderConfig {
  const url = req.url;
  const body = req.body;
  const method = req.method;


  if (useLocalLoader) {
    return { showGlobal: false, showLocal: true };
  }

  const fileUploadEndpoints = [
    '/s3/confirmUpload',
    '/s3/getUploadUrl',
    '/s3/uploadFile'
  ];

  if (fileUploadEndpoints.some((endpoint) => url.includes(endpoint))) {
    return { showGlobal: false, showLocal: false };
  }

  return { showGlobal: true, showLocal: false };
}
