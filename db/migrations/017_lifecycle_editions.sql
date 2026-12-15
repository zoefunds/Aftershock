ALTER TABLE market_studies DROP CONSTRAINT market_studies_kind_check,
 ADD CONSTRAINT market_studies_kind_check
 CHECK (kind IN ('activity','fragmentation','resilience','brief','lifecycle'));
