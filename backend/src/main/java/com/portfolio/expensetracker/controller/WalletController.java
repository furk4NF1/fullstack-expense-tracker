package com.portfolio.expensetracker.controller;
import com.portfolio.expensetracker.service.WalletService;
import com.portfolio.expensetracker.security.AppUserPrincipal;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import java.util.List;
@RestController @RequestMapping("/api/wallets")
public class WalletController {
    private final WalletService service;
    public WalletController(WalletService service) { this.service = service; }
    @GetMapping public List<WalletService.Response> list(@AuthenticationPrincipal AppUserPrincipal p) { return service.list(p.getId()); }
    @PostMapping @ResponseStatus(HttpStatus.CREATED)
    public WalletService.Response create(@Valid @RequestBody WalletService.Request r, @AuthenticationPrincipal AppUserPrincipal p) { return service.create(p.getId(), r); }
}
