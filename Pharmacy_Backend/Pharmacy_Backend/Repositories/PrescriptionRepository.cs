
using Microsoft.EntityFrameworkCore;
using Pharmacy_Backend.Data;
using Pharmacy_Backend.Models;
using Pharmacy_Backend.Repositories.Interfaces;

namespace Pharmacy_Backend.Repositories
{
    public class PrescriptionRepository : IPrescriptionRepository
    {
        private readonly PharmacyDbContext _context;

        public PrescriptionRepository(PharmacyDbContext context)
        {
            _context = context;
        }

        public async Task<Prescription> AddAsync(Prescription prescription)
        {
            _context.Prescriptions.Add(prescription);
            await _context.SaveChangesAsync();

            return prescription;
        }

        public async Task<Medicine?> GetActiveMedicineByIdAsync(int medicineId)
        {
            return await _context.Medicines
                .FirstOrDefaultAsync(m =>
                    m.Id == medicineId &&
                    m.IsActive);
        }

        public async Task<Prescription?> GetByIdAsync(int id)
        {
            return await _context.Prescriptions
                .Include(p => p.Medicine)
                .FirstOrDefaultAsync(p => p.Id == id);
        }

        public async Task<List<Prescription>> GetByUserIdAsync(string userId)
        {
            return await _context.Prescriptions
                .Include(p => p.Medicine)
                .Where(p => p.UserId == userId)
                .OrderByDescending(p => p.UploadedAt)
                .ToListAsync();
        }

        public async Task<List<Prescription>> GetAllAsync()
        {
            return await _context.Prescriptions
                .Include(p => p.Medicine)
                .OrderByDescending(p => p.UploadedAt)
                .ToListAsync();
        }

        public async Task UpdateAsync(Prescription prescription)
        {
            _context.Prescriptions.Update(prescription);
            await _context.SaveChangesAsync();
        }

        // Approve prescription and add medicine to customer's cart.
        public async Task<bool> ApproveAndAddToCartAsync(
            int prescriptionId,
            string reviewerId,
            CancellationToken cancellationToken = default)
        {
            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    cancellationToken);

            try
            {
                var prescription = await _context.Prescriptions
                    .Include(p => p.Medicine)
                    .FirstOrDefaultAsync(
                        p => p.Id == prescriptionId,
                        cancellationToken);

                if (prescription == null)
                    return false;

                if (prescription.Status != "Pending")
                    throw new ArgumentException(
                        "Only pending prescriptions can be approved.");

                if (prescription.MedicineId == null ||
                    prescription.Medicine == null)
                {
                    throw new ArgumentException(
                        "This prescription is not associated with a medicine.");
                }

                var medicine = prescription.Medicine;

                if (!medicine.IsActive)
                    throw new ArgumentException(
                        "This medicine is currently unavailable.");

                if (!medicine.RequiresPrescription)
                    throw new ArgumentException(
                        "This medicine does not require a prescription.");

                if (prescription.Quantity < 1)
                    throw new ArgumentException(
                        "Invalid prescription quantity.");

                var cart = await _context.Carts
                    .Include(c => c.Items)
                    .FirstOrDefaultAsync(
                        c => c.UserId == prescription.UserId,
                        cancellationToken);

                if (cart == null)
                {
                    cart = new Cart
                    {
                        UserId = prescription.UserId,
                        UpdatedAt = DateTime.UtcNow
                    };

                    _context.Carts.Add(cart);
                }

                var existingItem = cart.Items.FirstOrDefault(
                    i => i.MedicineId == medicine.Id);

                var existingQuantity = existingItem?.Quantity ?? 0;

                var newQuantity =
                    existingQuantity + prescription.Quantity;

                if (newQuantity > medicine.StockQuantity)
                {
                    throw new ArgumentException(
                        "Requested quantity exceeds available stock.");
                }

                if (existingItem == null)
                {
                    cart.Items.Add(new CartItem
                    {
                        MedicineId = medicine.Id,
                        Quantity = prescription.Quantity
                    });
                }
                else
                {
                    existingItem.Quantity = newQuantity;
                }

                cart.UpdatedAt = DateTime.UtcNow;

                prescription.Status = "Approved";
                prescription.ReviewedBy = reviewerId;
                prescription.ReviewedAt = DateTime.UtcNow;
                prescription.RejectionReason = null;

                await _context.SaveChangesAsync(cancellationToken);

                await transaction.CommitAsync(cancellationToken);

                return true;
            }
            catch
            {
                await transaction.RollbackAsync(cancellationToken);
                throw;
            }
        }
    }
}
