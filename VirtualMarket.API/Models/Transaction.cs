
namespace VirtualMarket.API.Models;

public class Transaction
{
    public int Id { get; set; }

    public int PortfolioId { get; set; }

    public int AssetId { get; set; }

    public string Type { get; set; } = string.Empty;

    public decimal Quantity { get; set; }

    public decimal Price { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Portfolio? Portfolio { get; set; }

    public Asset? Asset { get; set; }
}
