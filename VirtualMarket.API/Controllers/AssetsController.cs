
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VirtualMarket.API.Data;
using VirtualMarket.API.Models;

namespace VirtualMarket.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AssetsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public AssetsController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetAssets()
    {
        var assets = await _context.Assets
            .Select(a => new { a.Id, a.Name, a.Symbol, a.Type })
            .ToListAsync();

        return Ok(assets);
    }

    [HttpPost]
    public async Task<IActionResult> AddAsset(Asset asset)
    {
        bool exists = _context.Assets.Any(a => a.Symbol == asset.Symbol);

        if (exists)
        {
            return BadRequest(new
            {
                message = "Aktien finns redan."
            });
        }

        _context.Assets.Add(asset);
        await _context.SaveChangesAsync();

        return Ok(asset);
    }
}
