import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { AppComponent } from "./app";

describe("AppComponent", () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it("creates the application root", () => {
    const fixture = TestBed.createComponent(AppComponent);

    expect(fixture.componentInstance).toBeTruthy();
  });

  it("renders a three-line menu button and opens the side panel", () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    const menuButton = fixture.nativeElement.querySelector("#menu-button");
    expect(menuButton).toBeTruthy();
    expect(menuButton.querySelectorAll("span").length).toBe(3);
    expect(menuButton.parentElement?.firstElementChild).toBe(menuButton);

    menuButton.click();
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector("#side-navigation"),
    ).toBeTruthy();
    expect(
      fixture.nativeElement
        .querySelector("#side-navigation")
        .closest(".topbar"),
    ).toBeNull();
    expect(menuButton.getAttribute("aria-expanded")).toBe("true");
  });
});
