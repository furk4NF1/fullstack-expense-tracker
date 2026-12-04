package com.portfolio.expensetracker.controller;
import com.portfolio.expensetracker.service.WalletTransferService;
import com.portfolio.expensetracker.security.AppUserPrincipal;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import java.util.List;

@RestController @RequestMapping("/api/wallet-transfers")
public class WalletTransferController {
    private final WalletTransferService service;
    public WalletTransferController(WalletTransferService service) { this.service = service; }
    @GetMapping public List<WalletTransferService.Response> list(@AuthenticationPrincipal AppUserPrincipal p) { return service.list(p.getId()); }
    @PostMapping @ResponseStatus(HttpStatus.CREATED)
    public WalletTransferService.Response create(@Valid @RequestBody WalletTransferService.Request request,
                                                @AuthenticationPrincipal AppUserPrincipal p) { return service.create(p.getId(), request); }
}
