using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MyGarden.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddGardenAreas : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "GardenAreas",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    GardenId = table.Column<Guid>(type: "uuid", nullable: false),
                    Shape = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    Kind = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    SortOrder = table.Column<int>(type: "integer", nullable: false),
                    XCm = table.Column<double>(type: "double precision", nullable: false),
                    YCm = table.Column<double>(type: "double precision", nullable: false),
                    WidthCm = table.Column<double>(type: "double precision", nullable: true),
                    LengthCm = table.Column<double>(type: "double precision", nullable: true),
                    RadiusCm = table.Column<double>(type: "double precision", nullable: true),
                    Points = table.Column<string>(type: "jsonb", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_GardenAreas", x => x.Id);
                    table.ForeignKey(
                        name: "FK_GardenAreas_Gardens_GardenId",
                        column: x => x.GardenId,
                        principalTable: "Gardens",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_GardenAreas_GardenId",
                table: "GardenAreas",
                column: "GardenId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "GardenAreas");
        }
    }
}
