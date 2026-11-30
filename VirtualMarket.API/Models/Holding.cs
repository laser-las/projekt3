
namespace VirtualMarket.API.Models;

public class Holding
{
    public int Id { get; set; }

    public int PortfolioId { get; set; }

    public int AssetId { get; set; }

    public decimal Quantity { get; set; }

    public decimal AveragePurchasePrice { get; set; }

    public Portfolio? Portfolio { get; set; }

    public Asset? Asset { get; set; }
}
