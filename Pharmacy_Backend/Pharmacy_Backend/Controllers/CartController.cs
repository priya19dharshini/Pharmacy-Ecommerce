using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Pharmacy_Backend.DTOs.Cart;
using Pharmacy_Backend.Services;

namespace Pharmacy_Backend.Controllers
{
    [ApiController]
    [Route("api/cart")]
    [Authorize(Roles = "Customer")]
    public class CartController : ControllerBase
    {
        private readonly CartService _service;

        public CartController(CartService service)
        {
            _service = service;
        }

        private string GetUserId()
        {
            return User.FindFirstValue(ClaimTypes.NameIdentifier)
                ?? throw new UnauthorizedAccessException("User ID not found.");
        }

        [HttpGet]
        public Task<CartResponseDto> Get(CancellationToken ct)
        {
            return _service.Get(GetUserId(), ct);
        }

        [HttpPost("items")]
        public Task<CartResponseDto> Add(
            [FromBody] CartItemRequest request,
            CancellationToken ct)
        {
            return _service.Add(GetUserId(), request, ct);
        }

        [HttpPut("items/{id:int}")]
        public Task<CartResponseDto> Update(
            int id,
            [FromBody] UpdateCartItemRequest request,
            CancellationToken ct)
        {
            return _service.Update(GetUserId(), id, request.Quantity, ct);
        }

        [HttpDelete("items/{id:int}")]
        public async Task<IActionResult> Remove(
            int id,
            CancellationToken ct)
        {
            await _service.Remove(GetUserId(), id, ct);
            return NoContent();
        }

        [HttpDelete]
        public async Task<IActionResult> Clear(CancellationToken ct)
        {
            await _service.Clear(GetUserId(), ct);
            return NoContent();
        }
    }
}