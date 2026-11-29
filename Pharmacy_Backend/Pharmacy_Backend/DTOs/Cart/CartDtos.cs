namespace Pharmacy_Backend.DTOs.Cart;
public record CartItemRequest(int MedicineId, int Quantity);
public record UpdateCartItemRequest(int Quantity);
public record CartItemResponseDto(int CartItemId,int MedicineId,string MedicineName,decimal UnitPrice,int Quantity,decimal SubTotal,string? ImageUrl,int StockQuantity);
public record CartResponseDto(int CartId,List<CartItemResponseDto> Items,int TotalItems,decimal TotalAmount);
