# SynoSpecies [![Build Status](https://github.com/factsmission/synospecies/actions/workflows/pages.yml/badge.svg)](https://github.com/factsmission/synospecies/actions/workflows/pages.yml)

http://synospecies.factsmission.com/

SynoSpecies is built with [Deno](https://deno.com/) (v2). Build with

    deno task build

The static site is written to `dist/`. For development, run

    deno task serve

to serve `dist/` with live reload. The unit tests are run with

    deno task test

# About

SynoSpecies is a tool developed by FactsMission AG to leverage the RDF data
provided by Plazi. The RDF data of all treatments is available from
[SPARQL](https://www.w3.org/TR/sparql11-overview/) endpoints such as
[LINDAS](https://lindas.admin.ch/), Plazi's own endpoint and QLever. In the
settings (the gear icon in the header) you can choose which endpoint to use,
including a custom one serving the same data. SynoSpecies allows manually
writing and submitting such queries on the SPARQL page and sends such queries in
the background when using the search.

SynoSpecies is an Open Source application running purely in the browser, the
source code is available on
[GitHub](https://github.com/factsmission/synospecies/).

## [Plazi](http://plazi.org/)

Plazi is an association supporting and promoting the development of persistent
and openly accessible digital taxonomic literature. To this end Plazi will:

- Maintain a digital taxonomic literature repository to enable archiving of
  taxonomic treatments.
- Enhance submitted taxonomic treatments by creating TaxonX and Taxpub XML
  versions.
- Participate in the development of new models for publishing taxonomic
  treatments in order to maximize interoperability with other relevant
  cyberinfrastructure components (e.g., name servers, biodiversity resources,
  etc...)
- Advocate and educate about the vital importance of maintaining free and open
  access to scientific discourse and data

## [FactsMission](https://factsmission.com/)

FactsMission offers consulting and development services to create, process,
store, publish, and consume linked data. FactsMission helps you provide data in
such a way that it can be easily used as the foundation of different
applications as well as linked to as an authoritative source. FactsMission helps
you grow communities around your data to maximize its impact and increase your
organization’s influence.
