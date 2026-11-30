
using Microsoft.AspNetCore.Mvc;
using VirtualMarket.API.Services;

namespace VirtualMarket.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CryptoController : ControllerBase
{
    private readonly CryptoService _cryptoService;

    public CryptoController(CryptoService cryptoService)
    {
        _cryptoService = cryptoService;
    }

    [HttpGet("prices")]
    public async Task<IActionResult> GetPrices()
    {
        try
        {
            var prices = await _cryptoService.GetPricesAsync();

            return Ok(prices.RootElement);
        }
        catch (HttpRequestException)
        {
            return StatusCode(502, new
            {
                message = "Kunde inte hämta kryptopriser från CoinGecko."
            });
        }
    }
}
