
using Pharmacy_Backend.DTOs.Prescription;
using Pharmacy_Backend.Helpers;
using Pharmacy_Backend.Models;
using Pharmacy_Backend.Repositories.Interfaces;
using Pharmacy_Backend.Services.Interfaces;

namespace Pharmacy_Backend.Services
{
    public class PrescriptionService : IPrescriptionService
    {
        private readonly IPrescriptionRepository _repository;
        private readonly FileUploadHelper _fileHelper;

        public PrescriptionService(
            IPrescriptionRepository repository,
            FileUploadHelper fileHelper)
        {
            _repository = repository;
            _fileHelper = fileHelper;
        }


        public async Task<PrescriptionResponseDto> UploadAsync(
    string userId,
    IFormFile file,
    int medicineId,
    int quantity,
    int? orderId)
        {
            if (string.IsNullOrWhiteSpace(userId))
                throw new ArgumentException("Invalid customer.");

            if (file == null || file.Length == 0)
                throw new ArgumentException("Please upload a prescription file.");

            if (medicineId <= 0)
                throw new ArgumentException("Invalid medicine.");

            if (quantity <= 0)
                throw new ArgumentException("Quantity must be at least 1.");

            // Verify that the medicine exists and is active.
            var medicine = await _repository.GetActiveMedicineByIdAsync(medicineId);

            if (medicine == null)
                throw new ArgumentException("Medicine is unavailable.");

            // Only prescription-required medicines can use this upload flow.
            if (!medicine.RequiresPrescription)
                throw new ArgumentException(
                    "This medicine does not require a prescription.");

            // Check requested quantity against available stock.
            if (quantity > medicine.StockQuantity)
                throw new ArgumentException(
                    "Requested quantity exceeds available stock.");

            var savedFile = await _fileHelper.SaveFileAsync(file);

            try
            {
                var prescription = new Prescription
                {
                    UserId = userId,
                    OrderId = orderId,
                    MedicineId = medicineId,
                    Quantity = quantity,
                    FileName = savedFile.FileName,
                    FilePath = savedFile.StoredFileName,
                    UploadedAt = DateTime.UtcNow,
                    Status = "Pending"
                };

                var result = await _repository.AddAsync(prescription);

                var savedPrescription =
                    await _repository.GetByIdAsync(result.Id);

                return MapToDto(savedPrescription ?? result);
            }
            catch
            {
                _fileHelper.DeleteFile(savedFile.StoredFileName);
                throw;
            }
        }


        public async Task<List<PrescriptionResponseDto>>
            GetMyPrescriptionsAsync(string userId)
        {
            var items = await _repository.GetByUserIdAsync(userId);
            return items.Select(MapToDto).ToList();
        }

        public async Task<List<PrescriptionResponseDto>> GetAllAsync()
        {
            var items = await _repository.GetAllAsync();
            return items.Select(MapToDto).ToList();
        }

        public async Task<PrescriptionResponseDto?> GetByIdAsync(int id)
        {
            var item = await _repository.GetByIdAsync(id);
            return item == null ? null : MapToDto(item);
        }


        public async Task<bool> ReviewAsync(
            int id,
            string reviewerId,
            ReviewPrescriptionDto dto)
        {
            var item = await _repository.GetByIdAsync(id);

            if (item == null)
                return false;

            string status = dto.Status.Trim();

            if (status != "Approved" && status != "Rejected")
                throw new ArgumentException(
                    "Status must be Approved or Rejected.");

            if (status == "Rejected" &&
                string.IsNullOrWhiteSpace(dto.RejectionReason))
            {
                throw new ArgumentException(
                    "Rejection reason is required.");
            }

            if (item.Status != "Pending")
                throw new ArgumentException(
                    "Only pending prescriptions can be reviewed.");

            // Approval: add medicine to cart and approve
            // within one database transaction.
            if (status == "Approved")
            {
                return await _repository.ApproveAndAddToCartAsync(
                    id,
                    reviewerId);
            }

            // Rejection: update prescription without adding to cart.
            item.Status = "Rejected";
            item.ReviewedBy = reviewerId;
            item.ReviewedAt = DateTime.UtcNow;
            item.RejectionReason = dto.RejectionReason!.Trim();

            await _repository.UpdateAsync(item);

            return true;
        }


        public async Task<(string FilePath, string ContentType)?>
            GetFileAsync(int id)
        {
            var item = await _repository.GetByIdAsync(id);

            if (item == null)
                return null;

            string fullPath = _fileHelper.GetFilePath(item.FilePath);

            if (!File.Exists(fullPath))
                return null;

            string extension =
                Path.GetExtension(item.FilePath).ToLowerInvariant();

            string contentType = extension switch
            {
                ".pdf" => "application/pdf",
                ".jpg" or ".jpeg" => "image/jpeg",
                ".png" => "image/png",
                _ => "application/octet-stream"
            };

            return (fullPath, contentType);
        }


        private PrescriptionResponseDto MapToDto(Prescription prescription)
        {
            return new PrescriptionResponseDto
            {
                Id = prescription.Id,
                UserId = prescription.UserId,
                OrderId = prescription.OrderId,
                MedicineId = prescription.MedicineId,
                MedicineName = prescription.Medicine?.Name,
                Quantity = prescription.Quantity,
                FileName = prescription.FileName,
                FileUrl = $"/api/prescriptions/{prescription.Id}/file",
                UploadedAt = prescription.UploadedAt,
                Status = prescription.Status,
                ReviewedBy = prescription.ReviewedBy,
                ReviewedAt = prescription.ReviewedAt,
                RejectionReason = prescription.RejectionReason
            };
        }

    }
}
