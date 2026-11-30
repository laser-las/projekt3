
using Microsoft.AspNetCore.Mvc;
using VirtualMarket.API.Services;

namespace VirtualMarket.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class StocksController : ControllerBase
{
    private readonly StockService _stockService;

    public StocksController(StockService stockService)
    {
        _stockService = stockService;
    }

    [HttpGet("{symbol}")]
    public async Task<IActionResult> GetStock(string symbol)
    {
        try
        {
            var stock = await _stockService.GetQuoteAsync(
                symbol.ToUpper()
            );

            return Ok(stock);
        }
        catch (HttpRequestException)
        {
            return StatusCode(502, new
            {
                message = "Kunde inte hämta aktiekursen."
            });
        }
        catch (Exception ex)
        {
            return BadRequest(new
            {
                message = ex.Message
            });
        }
    }
}
