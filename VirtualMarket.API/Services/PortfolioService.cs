
using Microsoft.EntityFrameworkCore;
using VirtualMarket.API.Data;
using VirtualMarket.API.Models;

namespace VirtualMarket.API.Services;

public class PortfolioService
{
    private readonly ApplicationDbContext _context;

    public PortfolioService(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<string> BuyAsync(
        int userId,
        int assetId,
        decimal quantity,
        decimal currentPrice)
    {
        if (quantity <= 0)
            return "Antalet måste vara större än 0.";

        if (currentPrice <= 0)
            return "Aktiepriset måste vara större än 0.";

        var portfolio = await _context.Portfolios
            .FirstOrDefaultAsync(p => p.UserId == userId);

        if (portfolio == null)
            return "Ingen portfölj hittades.";

        var asset = await _context.Assets
            .FirstOrDefaultAsync(a => a.Id == assetId);

        if (asset == null)
            return "Aktien hittades inte.";

        decimal totalCost = quantity * currentPrice;

        if (portfolio.Balance < totalCost)
            return "Du har inte tillräckligt med pengar.";

        var holding = await _context.Holdings
            .FirstOrDefaultAsync(h =>
                h.PortfolioId == portfolio.Id &&
                h.AssetId == assetId);

        if (holding == null)
        {
            holding = new Holding
            {
                PortfolioId = portfolio.Id,
                AssetId = assetId,
                Quantity = quantity,
                AveragePurchasePrice = currentPrice
            };

            _context.Holdings.Add(holding);
        }
        else
        {
            decimal oldValue =
                holding.Quantity * holding.AveragePurchasePrice;

            decimal newValue = quantity * currentPrice;

            holding.Quantity += quantity;

            holding.AveragePurchasePrice =
                (oldValue + newValue) / holding.Quantity;
        }

        portfolio.Balance -= totalCost;

        var transaction = new Transaction
        {
            PortfolioId = portfolio.Id,
            AssetId = assetId,
            Type = "Köp",
            Quantity = quantity,
            Price = currentPrice,
            CreatedAt = DateTime.UtcNow
        };

        _context.Transactions.Add(transaction);

        await _context.SaveChangesAsync();

        return "Köpet genomfördes!";
    }

    public async Task<object?> GetPortfolioAsync(int userId)
    {
        var portfolio = await _context.Portfolios
            .Where(p => p.UserId == userId)
            .Select(p => new
            {
                p.Id,
                p.Balance,
                p.StartingCapital,
                p.Currency,

                Holdings = p.Holdings.Select(h => new
                {
                    h.AssetId,
                    h.Asset!.Name,
                    h.Asset.Symbol,
                    h.Quantity,
                    h.AveragePurchasePrice,
                    InvestedAmount =
                        h.Quantity * h.AveragePurchasePrice
                }).ToList()
            })
            .FirstOrDefaultAsync();

        return portfolio;
    }

public async Task<string> SellAsync(
    int userId,
    int assetId,
    decimal quantity,
    decimal currentPrice)
{
    if (quantity <= 0)
        return "Antalet måste vara större än 0.";

    if (currentPrice <= 0)
        return "Aktiepriset måste vara större än 0.";

    var portfolio = await _context.Portfolios
        .FirstOrDefaultAsync(p => p.UserId == userId);

    if (portfolio == null)
        return "Ingen portfölj hittades.";

    var holding = await _context.Holdings
        .FirstOrDefaultAsync(h =>
            h.PortfolioId == portfolio.Id &&
            h.AssetId == assetId);

    if (holding == null)
        return "Du äger inte den här aktien.";

    if (holding.Quantity < quantity)
        return "Du äger inte tillräckligt många aktier.";

    decimal totalValue = quantity * currentPrice;

    holding.Quantity -= quantity;
    portfolio.Balance += totalValue;

    if (holding.Quantity == 0)
    {
        _context.Holdings.Remove(holding);
    }

    var transaction = new Transaction
    {
        PortfolioId = portfolio.Id,
        AssetId = assetId,
        Type = "Sälj",
        Quantity = quantity,
        Price = currentPrice,
        CreatedAt = DateTime.UtcNow
    };

    _context.Transactions.Add(transaction);

    await _context.SaveChangesAsync();

    return "Försäljningen genomfördes!";
}

public async Task<object> GetTransactionsAsync(int userId)
{
    var transactions = await _context.Transactions
        .Where(t => t.Portfolio!.UserId == userId)
        .OrderByDescending(t => t.CreatedAt)
        .Select(t => new
        {
            t.Id,
            t.Type,
            t.Quantity,
            t.Price,
            TotalAmount = t.Quantity * t.Price,
            t.CreatedAt,
            AssetName = t.Asset!.Name,
            AssetSymbol = t.Asset.Symbol
        })
        .ToListAsync();

    return transactions;
}


public async Task<string> ResetAsync(int userId, decimal startingCapital)
{
    if (startingCapital <= 0)
        return "Startkapitalet måste vara större än 0.";

    var portfolio = await _context.Portfolios
        .Include(p => p.Holdings)
        .FirstOrDefaultAsync(p => p.UserId == userId);

    if (portfolio == null)
        return "Ingen portfölj hittades.";

    // Innehav nollställs, transaktionshistoriken sparas.
    _context.Holdings.RemoveRange(portfolio.Holdings);
    portfolio.Balance = startingCapital;
    portfolio.StartingCapital = startingCapital;

    await _context.SaveChangesAsync();

    return "Ekonomin har återställts!";
}

}
