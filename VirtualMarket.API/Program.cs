
using Microsoft.EntityFrameworkCore;
using VirtualMarket.API.Data;
using VirtualMarket.API.Services;


var builder = WebApplication.CreateBuilder(args);

// Registrera SQLite-databasen
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlite(
        builder.Configuration.GetConnectionString("DefaultConnection")
    )
);

// Registrera UserService
builder.Services.AddScoped<UserService>();

// Registrera API-tjänster
builder.Services.AddHttpClient<CryptoService>();
builder.Services.AddHttpClient<StockService>();
builder.Services.AddHttpClient<DataCedarService>();
// Registrera controllers och API-dokumentation
builder.Services.AddControllers();
builder.Services.AddOpenApi();

// Tillåt frontend att kommunicera med backend
builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        policy.WithOrigins("http://localhost:3000")
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

// Bygg applikationen
var app = builder.Build();

// API-dokumentation
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();

// Aktivera CORS
app.UseCors("Frontend");

app.MapControllers();

app.Run();
