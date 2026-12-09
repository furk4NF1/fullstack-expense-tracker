package com.portfolio.expensetracker.controller;

import com.portfolio.expensetracker.service.WalletStatementService;
import com.portfolio.expensetracker.security.AppUserPrincipal;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.format.annotation.DateTimeFormat;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/wallets")
public class WalletStatementController {
    private final WalletStatementService service;
    public WalletStatementController(WalletStatementService service) { this.service = service; }
    @GetMapping("/{id}/statement")
    public WalletStatementService.Statement statement(@AuthenticationPrincipal AppUserPrincipal user, @PathVariable Long id,
            @RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue="ALL") WalletStatementService.Kind type,
            @RequestParam(defaultValue="") String search) {
        return service.get(user.getId(), id, from, to, type, search);
    }
}
