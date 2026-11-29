using Microsoft.EntityFrameworkCore;
using Pharmacy_Backend.Data; using Pharmacy_Backend.DTOs.Cart; using Pharmacy_Backend.Models;
namespace Pharmacy_Backend.Services;
public class CartService { private readonly PharmacyDbContext db; public CartService(PharmacyDbContext db)=>this.db=db;
 public async Task<CartResponseDto> Get(string uid,CancellationToken ct){var c=await db.Carts.Include(x=>x.Items).ThenInclude(i=>i.Medicine).FirstOrDefaultAsync(x=>x.UserId==uid,ct);return Map(c);}

    public async Task<CartResponseDto> Add(
        string uid,
        CartItemRequest req,
        CancellationToken ct)
    {
        if (req.Quantity < 1)
            throw new ArgumentException(
                "Quantity must be at least 1.");

        var medicine = await db.Medicines
            .FirstOrDefaultAsync(
                x => x.Id == req.MedicineId && x.IsActive,
                ct)
            ?? throw new ArgumentException(
                "Medicine is unavailable.");

        // Prevent customers from bypassing prescription approval.
        if (medicine.RequiresPrescription)
        {
            throw new ArgumentException(
                "This medicine requires an approved prescription. " +
                "Please upload your prescription and wait for admin approval.");
        }

        var cart = await db.Carts
            .Include(x => x.Items)
            .FirstOrDefaultAsync(x => x.UserId == uid, ct);

        if (cart == null)
        {
            cart = new Cart
            {
                UserId = uid
            };

            db.Carts.Add(cart);
        }

        var item = cart.Items.FirstOrDefault(
            x => x.MedicineId == medicine.Id);

        var newQuantity =
            (item?.Quantity ?? 0) + req.Quantity;

        if (newQuantity > medicine.StockQuantity)
        {
            throw new ArgumentException(
                "Requested quantity exceeds available stock.");
        }

        if (item == null)
        {
            cart.Items.Add(new CartItem
            {
                MedicineId = medicine.Id,
                Quantity = req.Quantity
            });
        }
        else
        {
            item.Quantity = newQuantity;
        }

        cart.UpdatedAt = DateTime.UtcNow;

        await db.SaveChangesAsync(ct);

        return await Get(uid, ct);
    }
    public async Task<CartResponseDto> Update(string uid,int id,int qty,CancellationToken ct){if(qty<1)throw new ArgumentException("Quantity must be at least 1.");var c=await db.Carts.Include(x=>x.Items).ThenInclude(i=>i.Medicine).FirstOrDefaultAsync(x=>x.UserId==uid,ct)??throw new KeyNotFoundException("Cart not found.");var i=c.Items.FirstOrDefault(x=>x.Id==id)??throw new KeyNotFoundException("Cart item not found.");if(qty>i.Medicine.StockQuantity)throw new ArgumentException("Requested quantity exceeds available stock.");i.Quantity=qty;await db.SaveChangesAsync(ct);return Map(c);}
 public async Task Remove(string uid,int id,CancellationToken ct){var i=await db.CartItems.Include(x=>x.Cart).FirstOrDefaultAsync(x=>x.Id==id&&x.Cart.UserId==uid,ct);if(i==null)throw new KeyNotFoundException("Cart item not found.");db.CartItems.Remove(i);await db.SaveChangesAsync(ct);}
 public async Task Clear(string uid,CancellationToken ct){var c=await db.Carts.Include(x=>x.Items).FirstOrDefaultAsync(x=>x.UserId==uid,ct);if(c!=null){db.CartItems.RemoveRange(c.Items);await db.SaveChangesAsync(ct);}}
 private static CartResponseDto Map(Cart? c){var items=c?.Items.Select(i=>new CartItemResponseDto(i.Id,i.MedicineId,i.Medicine.Name,i.Medicine.Price,i.Quantity,i.Medicine.Price*i.Quantity,i.Medicine.ImageUrl,i.Medicine.StockQuantity)).ToList()??new();return new(c?.Id??0,items,items.Sum(x=>x.Quantity),items.Sum(x=>x.SubTotal));}}
