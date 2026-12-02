
using Microsoft.AspNetCore.Mvc;
using VirtualMarket.API.DTOs;
using VirtualMarket.API.Services;

namespace VirtualMarket.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class PortfolioController : ControllerBase
{
    private readonly PortfolioService _portfolioService;

    public PortfolioController(PortfolioService portfolioService)
    {
        _portfolioService = portfolioService;
    }

    [HttpPost("buy")]
    public async Task<IActionResult> Buy([FromBody] BuyDto dto)
    {
        string result = await _portfolioService.BuyAsync(
            dto.UserId,
            dto.AssetId,
            dto.Quantity,
            dto.CurrentPrice
        );

        if (result != "Köpet genomfördes!")
        {
            return BadRequest(new { message = result });
        }

        return Ok(new { message = result });
    }

    [HttpPost("sell")]
    public async Task<IActionResult> Sell([FromBody] BuyDto dto)
    {
        string result = await _portfolioService.SellAsync(
            dto.UserId,
            dto.AssetId,
            dto.Quantity,
            dto.CurrentPrice
        );

        if (result != "Försäljningen genomfördes!")
        {
            return BadRequest(new { message = result });
        }

        return Ok(new { message = result });
    }

    [HttpGet("user/{userId:int}")]
    public async Task<IActionResult> GetPortfolio(int userId)
    {
        var portfolio = await _portfolioService.GetPortfolioAsync(userId);

        if (portfolio == null)
        {
            return NotFound(new
            {
                message = "Portföljen hittades inte."
            });
        }

        return Ok(portfolio);
    }

    [HttpGet("user/{userId:int}/transactions")]
    public async Task<IActionResult> GetTransactions(int userId)
    {
        var transactions =
            await _portfolioService.GetTransactionsAsync(userId);

        return Ok(transactions);
    }

    [HttpPost("reset")]
    public async Task<IActionResult> Reset([FromBody] ResetDto dto)
    {
        string result = await _portfolioService.ResetAsync(
            dto.UserId,
            dto.StartingCapital
        );

        if (result != "Ekonomin har återställts!")
        {
            return BadRequest(new { message = result });
        }

        return Ok(new { message = result });
    }
}
