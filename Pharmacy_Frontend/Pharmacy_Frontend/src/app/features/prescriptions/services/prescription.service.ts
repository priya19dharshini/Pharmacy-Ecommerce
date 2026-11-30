
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface PrescriptionResponse {
  id: number;
  userId: string;
  orderId: number | null;
  medicineId: number | null;
  medicineName: string | null;
  quantity: number;
  fileName: string;
  fileUrl: string;
  uploadedAt: string;
  status: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  rejectionReason: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class PrescriptionService {
  private readonly http = inject(HttpClient);

  private readonly baseUrl =
    `${environment.apiUrl}/Prescriptions`;

  uploadPrescription(
    file: File,
    medicineId: number,
    quantity: number,
    orderId?: number
  ): Observable<PrescriptionResponse> {

    const formData = new FormData();

    formData.append('File', file);
    formData.append('MedicineId', medicineId.toString());
    formData.append('Quantity', quantity.toString());

    if (orderId !== undefined) {
      formData.append('OrderId', orderId.toString());
    }

    return this.http.post<PrescriptionResponse>(
      `${this.baseUrl}/upload`,
      formData
    );
  }

  getMyPrescriptions(): Observable<PrescriptionResponse[]> {
    return this.http.get<PrescriptionResponse[]>(
      `${this.baseUrl}/my`
    );
  }
  getAllPrescriptions(): Observable<PrescriptionResponse[]> {
  return this.http.get<PrescriptionResponse[]>(
    this.baseUrl
  );
}
reviewPrescription(
  id: number,
  status: 'Approved' | 'Rejected',
  rejectionReason?: string
): Observable<PrescriptionResponse> {
  return this.http.put<PrescriptionResponse>(
    `${this.baseUrl}/${id}/review`,
    {
      status,
      rejectionReason: rejectionReason ?? null
    }
  );
}
getPrescriptionFile(id: number): Observable<Blob> {
  return this.http.get(
    `${this.baseUrl}/${id}/file`,
    {
      responseType: 'blob'
    }
  );
}
}
