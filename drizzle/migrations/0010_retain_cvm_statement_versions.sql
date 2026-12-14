ALTER TABLE public.cvm_accounts DROP CONSTRAINT cvm_accounts_pkey;
ALTER TABLE public.cvm_accounts ADD PRIMARY KEY(cnpj,period_end,period_start,report,statement,account,version);