
namespace VirtualMarket.API.DTOs;

public class BuyDto
{
    public int UserId { get; set; }

    public int AssetId { get; set; }

    public decimal Quantity { get; set; }

    public decimal CurrentPrice { get; set; }
}
