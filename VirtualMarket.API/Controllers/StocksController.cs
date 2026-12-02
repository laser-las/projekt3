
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
            var quote = await _stockService.GetQuoteAsync(symbol, HttpContext.RequestAborted);
            return Ok(quote);
        }
        catch (InvalidOperationException ex)
        {
            return StatusCode(503, new { message = ex.Message });
        }
        catch (HttpRequestException)
        {
            return StatusCode(502, new
            {
                message = "Kunde inte hämta aktiekursen."
            });
        }
        catch (InvalidDataException ex)
        {
            return StatusCode(502, new { message = ex.Message });
        }
    }
}
