
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using VirtualMarket.API.Data;
using VirtualMarket.API.DTOs;
using VirtualMarket.API.Models;

namespace VirtualMarket.API.Services;

public class UserService
{
    private readonly ApplicationDbContext _context;
    private readonly PasswordHasher<User> _passwordHasher;

    public UserService(ApplicationDbContext context)
    {
        _context = context;
        _passwordHasher = new PasswordHasher<User>();
    }

    public async Task<string> RegisterAsync(RegisterDto dto)
    {
        bool emailExists = await _context.Users
            .AnyAsync(u => u.Email == dto.Email);

        if (emailExists)
        {
            return "E-postadressen används redan.";
        }

        bool usernameExists = await _context.Users
            .AnyAsync(u => u.Username == dto.Username);

        if (usernameExists)
        {
            return "Användarnamnet används redan.";
        }

        var user = new User
        {
            Username = dto.Username,
            Email = dto.Email
        };

        user.PasswordHash = _passwordHasher.HashPassword(
            user,
            dto.Password
        );

        // Skapa en portfölj till användaren
        user.Portfolio = new Portfolio
        {
            Balance = dto.StartingCapital,
            StartingCapital = dto.StartingCapital,
            Currency = "SEK",
            CreatedAt = DateTime.UtcNow
        };

        // Spara användaren och portföljen i databasen
        _context.Users.Add(user);

        await _context.SaveChangesAsync();

        return "Användaren har registrerats!";
    }

    public async Task<User?> LoginAsync(string email, string password)
    {
        var user = await _context.Users
            .FirstOrDefaultAsync(u => u.Email == email);

        if (user == null)
            return null;

        var result = _passwordHasher.VerifyHashedPassword(
            user,
            user.PasswordHash,
            password
        );

        return result == PasswordVerificationResult.Failed ? null : user;
    }
}
