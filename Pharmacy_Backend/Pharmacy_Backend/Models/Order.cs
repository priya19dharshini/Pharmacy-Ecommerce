using System.ComponentModel.DataAnnotations.Schema;

namespace Pharmacy_Backend.Models
{
    [Table("Orders")]
    public class Order
    {
        public int Id { get; set; }

        public string UserId { get; set; } = string.Empty;

        public DateTime OrderDate { get; set; } = DateTime.UtcNow;

        public string DeliveryAddress { get; set; } = string.Empty;

        public string PaymentMethod { get; set; } = "COD";

        public string Status { get; set; } = "Placed";

        public decimal TotalAmount { get; set; }

        public ICollection<OrderItem> Items { get; set; } =
            new List<OrderItem>();

        public int? PrescriptionId { get; set; }
    }

    [Table("OrderItems")]
    public class OrderItem
    {
        public int Id { get; set; }

        public int OrderId { get; set; }

        public Order Order { get; set; } = null!;

        public int MedicineId { get; set; }

        public Medicine Medicine { get; set; } = null!;

        public string MedicineName { get; set; } = string.Empty;

        public decimal UnitPrice { get; set; }

        public int Quantity { get; set; }

        public decimal SubTotal { get; set; }
    }
}