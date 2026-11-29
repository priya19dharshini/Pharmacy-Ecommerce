using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Http;

namespace Pharmacy_Backend.DTOs.Prescription
{
    public class UploadPrescriptionDto
    {
        [Required]
        public IFormFile File { get; set; } = null!;

        [Required]
        [Range(1, int.MaxValue)]
        public int MedicineId { get; set; }

        [Required]
        [Range(1, int.MaxValue)]
        public int Quantity { get; set; } = 1;

        public int? OrderId { get; set; }
    }
}