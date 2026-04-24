import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, from, of, retry } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { S3UploadResponse } from '../../models';
import { GenericHttpService } from '../generic/generic-http.service';

@Injectable({
  providedIn: 'root',
})
export class S3Service extends GenericHttpService {
  private apiUrl = environment.apiUrl;

  constructor(http: HttpClient) {
    super(http);
  }

  /**
   * Get signed URL and form data for S3 upload
   */
  getUploadUrl(filename: string, taskId: string): Observable<S3UploadResponse> {
    return this.post<S3UploadResponse>(
      `${this.apiUrl}/s3/getUploadUrl`,
      { filename, taskId },
      { withCredentials: true },
      true,
    );
  }

  /**
   * Upload file directly to S3 using presigned URL
   */
  uploadToS3(
    uploadUrl: string,
    fields: Record<string, string>,
    file: File,
  ): Observable<Response> {
    const formData = new FormData();
    
    // Add fields in correct order
    Object.keys(fields).forEach((key) => {
      formData.append(key, fields[key]);
    });
formData.append('Content-Type', fields['ContentType']);
    formData.append('file', file);

    console.log('Uploading file:', uploadUrl, formData);
    return from(
      fetch(uploadUrl, {
        method: 'POST',
        body: formData,
      }),
    ).pipe(
      retry(3),
      catchError((err) => {
        console.error('Upload failed after retries:', err);
        return of(
          new Response(null, { status: 500, statusText: 'Upload failed' }),
        );
      }),
    );
  }

  /**
   * Confirm the upload completion
   */
  confirmUpload(uploadSessionId: string): Observable<any> {
    return this.post<any>(
      `${this.apiUrl}/s3/confirmUpload`,
      { uploadSessionId },
      { withCredentials: true },
      true, 
    );
  }

  /**
   * Complete file upload process (get URL, upload to S3, confirm)
   */
  uploadFile(file: File, taskId: string): Observable<any> {
    return new Observable((observer) => {
      this.getUploadUrl(file.name, taskId).subscribe({
        next: (uploadData) => {
          const uploadUrl = uploadData.uploadUrl.url;
          const fields = uploadData.uploadUrl.fields || {};
          const uploadSessionId = uploadData.uploadSessionId;
          this.uploadToS3(uploadUrl, fields, file).subscribe({
            next: (uploadResponse) => {
              if (uploadResponse.ok || uploadResponse.status === 204) {
                this.confirmUpload(uploadSessionId).subscribe({
                  next: (confirmResponse) => {
                    observer.next({
                      success: true,
                      fileKey: confirmResponse.fileKey,
                      uploadedAt: confirmResponse.uploadedAt,
                      uploadSessionId: uploadSessionId,
                    });
                    observer.complete();
                  },
                  error: (error) => observer.error(error),
                });
              } else {
                observer.error(new Error('Upload to S3 failed'));
              }
            },
            error: (error) => observer.error(error),
          });
        },
        error: (error) => observer.error(error),
      });
    });
  }
  /**
   * Get the S3 file URL for a given upload session ID
   */
  getDownloadUrl(fileKey: string): Observable<any> {
    return this.post<any>(
      `${this.apiUrl}/s3/getDownloadUrl`,
      { fileKey },
      { withCredentials: true },
      true, 
    );
  }

   /**
   * Get the S3 file URL for viewing a file
   */

  getPreSignedUrl(fileKey: string): Observable<any> {
    return this.post<any>(
      `${this.apiUrl}/s3/getReportDownloadUrl`,
      { fileKey },
      { withCredentials: true },
      true, 
    );
  }

  /**
   * Delete a file from S3
   */
  deleteFile(fileKey: string): Observable<any> {
    return this.post<any>(
      `${this.apiUrl}/s3/deleteFile`,
      { fileKey },
      { withCredentials: true },
      true, 
    );
  }
}
