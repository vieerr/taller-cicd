--
-- PostgreSQL database dump
--

\restrict goKpxb0Nzbm5pmGMgvJSI0vvjJ5Yh9X9TEb4cVFLUV2Kc59LJ3uXUA0DCCNlbMd

-- Dumped from database version 17.12 (Debian 17.12-1.pgdg13+1)
-- Dumped by pg_dump version 17.12 (Debian 17.12-1.pgdg13+1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: uuid-ossp; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA public;


--
-- Name: EXTENSION "uuid-ossp"; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION "uuid-ossp" IS 'generate universally unique identifiers (UUIDs)';


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: persona; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.persona (
    id_persona uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    nombres character varying(100) NOT NULL,
    apellidos character varying(100) NOT NULL,
    identificacion character varying(20) NOT NULL,
    correo character varying(150) NOT NULL,
    telefono character varying(20),
    estado boolean DEFAULT true NOT NULL
);


--
-- Data for Name: persona; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.persona (id_persona, nombres, apellidos, identificacion, correo, telefono, estado) FROM stdin;
b59d6762-2082-445e-9a3d-defbdac8ec2b	Ana	Perez	1712345678	ana@example.com	0991234567	t
\.


--
-- Name: persona PK_a5b8321cce9bc11ca8931257ca3; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.persona
    ADD CONSTRAINT "PK_a5b8321cce9bc11ca8931257ca3" PRIMARY KEY (id_persona);


--
-- Name: persona UQ_cd9577a78e7334321f9abc96cb4; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.persona
    ADD CONSTRAINT "UQ_cd9577a78e7334321f9abc96cb4" UNIQUE (identificacion);


--
-- PostgreSQL database dump complete
--

\unrestrict goKpxb0Nzbm5pmGMgvJSI0vvjJ5Yh9X9TEb4cVFLUV2Kc59LJ3uXUA0DCCNlbMd

