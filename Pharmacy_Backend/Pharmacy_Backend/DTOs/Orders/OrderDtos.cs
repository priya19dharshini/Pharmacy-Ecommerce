namespace Pharmacy_Backend.DTOs.Orders;
public class CreateOrderDto { public string DeliveryAddress {get;set;} = string.Empty; public string PaymentMethod {get;set;} = "COD"; public int? PrescriptionId {get;set;} }
public record OrderItemResponseDto(int OrderItemId,int MedicineId,string MedicineName,int Quantity,decimal UnitPrice,decimal SubTotal);
public record OrderResponseDto(int OrderId,DateTime OrderDate,string DeliveryAddress,string PaymentMethod,string Status,decimal TotalAmount,List<OrderItemResponseDto> Items,int? PrescriptionId,string? PrescriptionStatus);
