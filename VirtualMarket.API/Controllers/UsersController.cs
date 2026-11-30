
using Microsoft.AspNetCore.Mvc;
using VirtualMarket.API.DTOs;
using VirtualMarket.API.Services;

namespace VirtualMarket.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UsersController : ControllerBase
{
    private readonly UserService _userService;

    public UsersController(UserService userService)
    {
        _userService = userService;
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterDto dto)
    {
        string result = await _userService.RegisterAsync(dto);

        if (result != "Användaren har registrerats!")
        {
            return BadRequest(new { message = result });
        }

        return Ok(new { message = result });
    }
}
