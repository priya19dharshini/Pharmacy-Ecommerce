namespace Pharmacy_Backend.Models;
public class Cart { public int Id {get;set;} public string UserId {get;set;} = string.Empty; public DateTime UpdatedAt {get;set;} = DateTime.UtcNow; public ICollection<CartItem> Items {get;set;} = new List<CartItem>(); }
public class CartItem { public int Id {get;set;} public int CartId {get;set;} public Cart Cart {get;set;} = null!; public int MedicineId {get;set;} public Medicine Medicine {get;set;} = null!; public int Quantity {get;set;} }
