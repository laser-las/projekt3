
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VirtualMarket.API.Data;
using VirtualMarket.API.DTOs;
using VirtualMarket.API.Services;

namespace VirtualMarket.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UsersController : ControllerBase
{
    private readonly UserService _userService;
    private readonly ApplicationDbContext _context;

    public UsersController(
        UserService userService,
        ApplicationDbContext context)
    {
        _userService = userService;
        _context = context;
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

    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginDto dto)
    {
        var user = await _userService.LoginAsync(dto.Email, dto.Password);

        if (user == null)
        {
            return Unauthorized(new
            {
                message = "Fel e-postadress eller lösenord."
            });
        }

        return Ok(new { user.Id, user.Username, user.Email });
    }

    [HttpGet]
    public async Task<IActionResult> GetUsers()
    {
        var users = await _context.Users
            .Select(u => new
            {
                u.Id,
                u.Username,
                u.Email
            })
            .ToListAsync();

        return Ok(users);
    }
}
